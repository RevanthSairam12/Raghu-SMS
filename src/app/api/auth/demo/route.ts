import { NextRequest, NextResponse } from 'next/server';
import { generateToken, checkRateLimit, getClientIP } from '@/lib/auth';
import { LoginCredentials, ApiResponse, AuthResponse } from '@/types';

export async function POST(request: NextRequest) {
  // Only allow demo authentication in development mode
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({
      success: false,
      error: 'Demo authentication is not available in production. Please use the regular login.'
    } as ApiResponse, { status: 403 });
  }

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

    // Demo mode - accept any credentials
    // Use a fixed UUID for demo users to match database schema
    const demoUser = {
      id: '123e4567-e89b-12d3-a456-426614174000', // Fixed demo UUID
      username: username.toLowerCase(),
      email: `${username.toLowerCase()}@demo.com`,
      role: 'teacher' as const,
      fullName: `${username} (Demo)`,
      department: 'Computer Science',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastLogin: new Date()
    };

    // Generate JWT token
    const token = generateToken(demoUser);

    // Create response
    const authResponse: AuthResponse = {
      success: true,
      token,
      user: demoUser,
      message: 'Demo login successful'
    };

    const response = NextResponse.json(authResponse);

    // Set HTTP-only cookie
    const maxAge = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000; // 30 days or 24 hours
    response.cookies.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge,
      path: '/'
    });

    return response;

  } catch (error) {
    console.error('Demo login error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    } as ApiResponse, { status: 500 });
  }
}