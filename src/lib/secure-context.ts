import { supabaseAdmin } from '@/lib/supabase';
import { NextRequest } from 'next/server';

export interface UserContext {
  id: string;
  email: string;
  role: 'admin' | 'teacher' | 'staff' | 'student';
  fullName: string;
  isActive: boolean;
}

export class SecureContextManager {
  private static contexts = new Map<string, UserContext>();

  /**
   * Set user context for database operations with RLS
   */
  static async setUserContext(userId: string, userRole: string): Promise<void> {
    try {
      // Set database session variables for RLS
      await supabaseAdmin.rpc('set_user_context', {
        user_id_param: userId,
        user_role_param: userRole
      });
    } catch (error) {
      console.error('Failed to set user context:', error);
      throw new Error('Failed to initialize secure session');
    }
  }

  /**
   * Clear user context from database session
   */
  static async clearUserContext(): Promise<void> {
    try {
      await supabaseAdmin.rpc('clear_user_context');
    } catch (error) {
      console.error('Failed to clear user context:', error);
    }
  }

  /**
   * Authenticate user from session token and set context
   */
  static async authenticateAndSetContext(sessionToken: string): Promise<UserContext | null> {
    try {
      // Check if we have cached context
      if (this.contexts.has(sessionToken)) {
        const context = this.contexts.get(sessionToken)!;
        await this.setUserContext(context.id, context.role);
        return context;
      }

      // Validate session token (this is a simple example - you'd want JWT or similar)
      const { data: session, error } = await supabaseAdmin
        .from('user_sessions')
        .select('*')
        .eq('token', sessionToken)
        .eq('is_active', true)
        .gt('expires_at', new Date().toISOString())
        .single();

      if (error || !session) {
        return null;
      }

      // Get user details
      const { data: user, error: userError } = await supabaseAdmin
        .from('users')
        .select('*')
        .eq('id', session.user_id)
        .eq('is_active', true)
        .single();

      if (userError || !user) {
        return null;
      }

      const userContext: UserContext = {
        id: user.id,
        email: user.email,
        role: user.role,
        fullName: user.full_name,
        isActive: user.is_active
      };

      // Cache context
      this.contexts.set(sessionToken, userContext);

      // Set database context
      await this.setUserContext(user.id, user.role);

      return userContext;
    } catch (error) {
      console.error('Authentication failed:', error);
      return null;
    }
  }

  /**
   * Get user context from request headers
   */
  static async getContextFromRequest(request: NextRequest): Promise<UserContext | null> {
    const sessionToken = request.headers.get('authorization')?.replace('Bearer ', '') ||
                        request.cookies.get('session')?.value;

    if (!sessionToken) {
      return null;
    }

    return await this.authenticateAndSetContext(sessionToken);
  }

  /**
   * Execute database operation with user context
   */
  static async executeWithContext<T>(
    sessionToken: string,
    operation: (context: UserContext) => Promise<T>
  ): Promise<T> {
    const context = await this.authenticateAndSetContext(sessionToken);
    
    if (!context) {
      throw new Error('Invalid session or unauthorized access');
    }

    try {
      const result = await operation(context);
      return result;
    } finally {
      await this.clearUserContext();
    }
  }

  /**
   * Execute operation with service role context (bypasses RLS)
   */
  static async executeAsService<T>(operation: () => Promise<T>): Promise<T> {
    try {
      // Service role operations automatically bypass RLS
      return await operation();
    } catch (error) {
      console.error('Service operation failed:', error);
      throw error;
    }
  }

  /**
   * Validate user has required permissions
   */
  static async validatePermission(
    context: UserContext,
    operation: 'read' | 'insert' | 'update' | 'delete',
    resource: string,
    resourceOwnerId?: string
  ): Promise<boolean> {
    try {
      const { data: isValid } = await supabaseAdmin.rpc('validate_user_operation', {
        operation_type: operation,
        resource_name: resource,
        resource_owner_id: resourceOwnerId
      });

      return isValid === true;
    } catch (error) {
      console.error('Permission validation failed:', error);
      return false;
    }
  }

  /**
   * Create secure session for user
   */
  static async createSession(
    userId: string,
    ipAddress: string,
    userAgent: string
  ): Promise<string> {
    try {
      const sessionToken = crypto.randomUUID();
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24); // 24 hour sessions

      const { error } = await supabaseAdmin
        .from('user_sessions')
        .insert({
          token: sessionToken,
          user_id: userId,
          ip_address: ipAddress,
          user_agent: userAgent,
          expires_at: expiresAt.toISOString(),
          is_active: true
        });

      if (error) {
        throw error;
      }

      return sessionToken;
    } catch (error) {
      console.error('Failed to create session:', error);
      throw new Error('Failed to create secure session');
    }
  }

  /**
   * Invalidate session
   */
  static async invalidateSession(sessionToken: string): Promise<void> {
    try {
      await supabaseAdmin
        .from('user_sessions')
        .update({ is_active: false })
        .eq('token', sessionToken);

      // Remove from cache
      this.contexts.delete(sessionToken);
      
      await this.clearUserContext();
    } catch (error) {
      console.error('Failed to invalidate session:', error);
    }
  }

  /**
   * Clean up expired sessions
   */
  static async cleanupExpiredSessions(): Promise<void> {
    try {
      await supabaseAdmin
        .from('user_sessions')
        .update({ is_active: false })
        .lt('expires_at', new Date().toISOString());

      // Clear expired contexts from cache
      this.contexts.clear();
    } catch (error) {
      console.error('Failed to cleanup expired sessions:', error);
    }
  }
}

/**
 * Middleware helper to extract and validate user context
 */
export async function withUserContext<T>(
  request: NextRequest,
  handler: (context: UserContext) => Promise<T>
): Promise<T> {
  const context = await SecureContextManager.getContextFromRequest(request);
  
  if (!context) {
    throw new Error('Authentication required');
  }

  return await handler(context);
}

/**
 * Decorator for API routes that require authentication
 */
export function requireAuth(roles?: string[]) {
  return function <T extends any[], R>(
    target: any,
    propertyName: string,
    descriptor: TypedPropertyDescriptor<(...args: T) => Promise<R>>
  ) {
    const method = descriptor.value!;
    
    descriptor.value = async function (...args: T): Promise<R> {
      const request = args.find(arg => arg instanceof Request) as NextRequest;
      
      if (!request) {
        throw new Error('Request object not found');
      }

      const context = await SecureContextManager.getContextFromRequest(request);
      
      if (!context) {
        throw new Error('Authentication required');
      }

      if (roles && !roles.includes(context.role)) {
        throw new Error('Insufficient permissions');
      }

      return method.apply(this, args);
    };
  };
}

export default SecureContextManager;