import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { generateToken, checkRateLimit, getClientIP } from '@/lib/auth';
import { LoginCredentials, ApiResponse, AuthResponse } from '@/types';
import { auditLogger } from '@/lib/audit-logger';
import bcrypt from 'bcryptjs';

export async function POST(request: NextRequest) {
  try {
    const clientIP = getClientIP(request);
    
    // Rate limiting - 5 login attempts per IP per 15 minutes
    if (!checkRateLimit(`login_${clientIP}`, 5, 15 * 60 * 1000)) {
      return NextResponse.json({
        success: false,
        error: 'Too many login attempts. Please try again later.'
      } as ApiResponse, { status: 429 });
    }

    const { username, password, rememberMe }: LoginCredentials = await request.json();

    if (!username || !password) {
      return NextResponse.json({
        success: false,
        error: 'Username and password are required'
      } as ApiResponse, { status: 400 });
    }

    // Query user from Supabase
    const { data: user, error: userError } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('username', username.toLowerCase())
      .eq('is_active', true)
      .single();

    if (userError || !user) {
      // Log failed login attempt - user not found
      await auditLogger.logAuthEvent({
        action: 'failed_login',
        success: false,
        errorMessage: 'Invalid username - user not found',
        ipAddress: clientIP,
        userAgent: request.headers.get('user-agent') || undefined
      });
      
      return NextResponse.json({
        success: false,
        error: 'Invalid username or password'
      } as ApiResponse, { status: 401 });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      // Log failed login attempt - invalid password
      await auditLogger.logAuthEvent({
        user: {
          id: user.id,
          email: user.email,
          role: user.role
        },
        action: 'failed_login',
        success: false,
        errorMessage: 'Invalid password',
        ipAddress: clientIP,
        userAgent: request.headers.get('user-agent') || undefined
      });
      
      // Log to security_logs for real-time monitoring
      try {
        await supabaseAdmin
          .from('security_logs')
          .insert({
            event_type: 'failed_login',
            severity_level: 'high',
            ip_address: clientIP,
            user_agent: request.headers.get('user-agent') || '',
            event_details: {
              attempted_username: username,
              reason: 'invalid_password',
              user_exists: true,
              timestamp: new Date().toISOString()
            }
          });
      } catch (securityLogError) {
        console.error('Failed to log security event:', securityLogError);
      }
      
      return NextResponse.json({
        success: false,
        error: 'Invalid username or password'
      } as ApiResponse, { status: 401 });
    }

    // Update last login
    const now = new Date();
    await supabaseAdmin
      .from('users')
      .update({ last_login: now.toISOString() })
      .eq('id', user.id);

    // Create user object for token
    const userForToken = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      fullName: user.full_name,
      department: user.department,
      isActive: user.is_active,
      createdAt: user.created_at,
      updatedAt: user.updated_at,
      lastLogin: now
    };

    const token = generateToken(userForToken);

    // Log successful login to audit_logs
    await auditLogger.logAuthEvent({
      user: userForToken,
      action: 'login',
      success: true,
      ipAddress: clientIP,
      userAgent: request.headers.get('user-agent') || undefined
    });
    
    // Also log to security_logs for real-time monitoring
    try {
      await supabaseAdmin
        .from('security_logs')
        .insert({
          event_type: 'successful_login',
          severity_level: 'low',
          ip_address: clientIP,
          user_agent: request.headers.get('user-agent') || '',
          event_details: {
            username: userForToken.username,
            role: userForToken.role,
            login_method: 'password',
            remember_me: rememberMe,
            timestamp: now.toISOString()
          }
        });
    } catch (securityLogError) {
      console.error('Failed to log security event:', securityLogError);
    }

    // Create response
    const authResponse: AuthResponse = {
      success: true,
      token,
      user: userForToken,
      message: 'Login successful'
    };

    const response = NextResponse.json(authResponse);

    // Set HTTP-only cookie if remember me is checked
    if (rememberMe) {
      response.cookies.set('auth-token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
        path: '/'
      });
    } else {
      response.cookies.set('auth-token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
        path: '/'
      });
    }

    return response;

  } catch (error) {
    console.error('Login error:', error);
    
    // Log system error during login
    try {
      await auditLogger.logAuthEvent({
        action: 'failed_login',
        success: false,
        errorMessage: error instanceof Error ? error.message : 'System error during login',
        ipAddress: getClientIP(request),
        userAgent: request.headers.get('user-agent') || undefined
      });
    } catch (auditError) {
      console.error('Failed to log login error:', auditError);
    }
    
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    } as ApiResponse, { status: 500 });
  }
}