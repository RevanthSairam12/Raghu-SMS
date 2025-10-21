import * as jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { NextRequest } from 'next/server';
import { User } from '@/types';

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';
const SESSION_TIMEOUT = process.env.SESSION_TIMEOUT || '15m';

// JWT token payload interface
export interface JWTPayload {
  userId: string;
  username: string;
  role: 'teacher' | 'admin';
  email: string;
  iat?: number;
  exp?: number;
}

// Session information interface
export interface SessionInfo {
  user: User;
  token: string;
  expiresAt: Date;
}

/**
 * Generate JWT token for user authentication
 */
export function generateToken(user: User): string {
  const payload: JWTPayload = {
    userId: user.id,
    username: user.username,
    role: user.role,
    email: user.email
  };

  return jwt.sign(payload, JWT_SECRET as string, {
    expiresIn: JWT_EXPIRES_IN,
    issuer: 'teacher-sms',
    audience: 'teacher-sms-client'
  });
}

/**
 * Verify JWT token and extract payload
 */
export function verifyToken(token: string): JWTPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET as string, {
      issuer: 'teacher-sms',
      audience: 'teacher-sms-client'
    }) as JWTPayload;
    
    return decoded;
  } catch (error) {
    console.error('Token verification failed:', error);
    return null;
  }
}

/**
 * Hash password using bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = parseInt(process.env.BCRYPT_ROUNDS || '12');
  return bcrypt.hash(password, saltRounds);
}

/**
 * Compare password with hash
 */
export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Generate secure session token
 */
export function generateSessionToken(): string {
  return jwt.sign(
    { sessionId: generateRandomId() },
    JWT_SECRET as string,
    { expiresIn: SESSION_TIMEOUT }
  );
}

/**
 * Extract token from request headers
 */
export function extractTokenFromRequest(request: NextRequest): string | null {
  // Check Authorization header (Bearer token)
  const authHeader = request.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }

  // Check cookies
  const tokenFromCookie = request.cookies.get('auth-token')?.value;
  if (tokenFromCookie) {
    return tokenFromCookie;
  }

  return null;
}

/**
 * Get user information from request
 */
export async function getUserFromRequest(request: NextRequest): Promise<User | null> {
  const token = extractTokenFromRequest(request);
  if (!token) {
    return null;
  }

  const payload = verifyToken(token);
  if (!payload) {
    return null;
  }

  // In a real implementation, you might want to fetch fresh user data from database
  // For now, we'll construct user object from JWT payload
  
  // For demo user, return proper data
  if (payload.userId === '123e4567-e89b-12d3-a456-426614174000') {
    return {
      id: payload.userId,
      username: payload.username,
      email: payload.email,
      role: payload.role,
      fullName: 'Demo User',
      department: 'Computer Science',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }
  
  return {
    id: payload.userId,
    username: payload.username,
    email: payload.email,
    role: payload.role,
    fullName: payload.username, // Fallback to username
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  };
}

/**
 * Check if user has required role
 */
export function hasRole(user: User | null, requiredRole: 'teacher' | 'admin' | 'any'): boolean {
  if (!user || !user.isActive) {
    return false;
  }

  if (requiredRole === 'any') {
    return true;
  }

  if (requiredRole === 'admin') {
    return user.role === 'admin';
  }

  if (requiredRole === 'teacher') {
    return user.role === 'teacher' || user.role === 'admin'; // Admin can access teacher functions
  }

  return false;
}

/**
 * Generate random ID for sessions
 */
function generateRandomId(): string {
  return Math.random().toString(36).substring(2, 15) + 
         Math.random().toString(36).substring(2, 15);
}

/**
 * Validate password strength
 */
export function validatePassword(password: string): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }
  
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  
  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number');
  }
  
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    errors.push('Password must contain at least one special character');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Get client IP address from request
 */
export function getClientIP(request: NextRequest): string {
  // Try various headers that might contain the real IP
  const forwarded = request.headers.get('x-forwarded-for');
  const realIP = request.headers.get('x-real-ip');
  const cfConnectingIP = request.headers.get('cf-connecting-ip');
  
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  
  if (realIP) {
    return realIP;
  }
  
  if (cfConnectingIP) {
    return cfConnectingIP;
  }
  
  // Fallback to connection remote address
  return request.ip || 'unknown';
}

/**
 * Get user agent from request
 */
export function getUserAgent(request: NextRequest): string {
  return request.headers.get('user-agent') || 'unknown';
}

/**
 * Create session cookie options
 */
export function createSessionCookieOptions(isProduction: boolean = false) {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'strict' as const,
    maxAge: 24 * 60 * 60 * 1000, // 24 hours in milliseconds
    path: '/'
  };
}

/**
 * Rate limiting helper - simple in-memory implementation
 * In production, use Redis or similar
 */
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

export function checkRateLimit(
  identifier: string, 
  maxRequests: number = 10, 
  windowMs: number = 15 * 60 * 1000 // 15 minutes
): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(identifier);

  if (!record || now > record.resetTime) {
    rateLimitMap.set(identifier, { count: 1, resetTime: now + windowMs });
    return true;
  }

  if (record.count >= maxRequests) {
    return false;
  }

  record.count++;
  return true;
}

/**
 * Clear expired rate limit entries (call periodically)
 */
export function cleanupRateLimit(): void {
  const now = Date.now();
  for (const [key, record] of rateLimitMap.entries()) {
    if (now > record.resetTime) {
      rateLimitMap.delete(key);
    }
  }
}

// Initialize cleanup interval (run every 5 minutes)
if (typeof window === 'undefined') {
  setInterval(cleanupRateLimit, 5 * 60 * 1000);
}