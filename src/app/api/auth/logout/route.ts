import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest, getClientIP } from '@/lib/auth';
import { ApiResponse } from '@/types';
import { auditLogger } from '@/lib/audit-logger';

export async function POST(request: NextRequest) {
  try {
    // Get current user for logging purposes
    const user = await getUserFromRequest(request);
    
    // Log successful logout if user exists
    if (user) {
      await auditLogger.logAuthEvent({
        user,
        action: 'logout',
        success: true,
        ipAddress: getClientIP(request),
        userAgent: request.headers.get('user-agent') || undefined
      });
    }
    
    // Create response
    const response = NextResponse.json({
      success: true,
      message: 'Logged out successfully'
    } as ApiResponse);

    // Clear the authentication cookie
    response.cookies.delete('auth-token');
    
    // Alternative method to ensure cookie is cleared
    response.cookies.set('auth-token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 0, // Expire immediately
      path: '/'
    });

    return response;

  } catch (error) {
    console.error('Logout error:', error);
    
    // Try to log failed logout attempt
    try {
      const user = await getUserFromRequest(request);
      if (user) {
        await auditLogger.logAuthEvent({
          user,
          action: 'logout',
          success: false,
          errorMessage: error instanceof Error ? error.message : 'Logout failed',
          ipAddress: getClientIP(request),
          userAgent: request.headers.get('user-agent') || undefined
        });
      }
    } catch (auditError) {
      console.error('Failed to log logout error:', auditError);
    }
    
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    } as ApiResponse, { status: 500 });
  }
}