import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getUserFromRequest, hasRole } from '@/lib/auth';

// Define protected routes and their required roles
const protectedRoutes = {
  '/dashboard': 'teacher',
  '/students': 'teacher',
  '/attendance': 'teacher',
  '/api/students': 'teacher',
  '/api/attendance': 'teacher',
  '/api/dashboard': 'teacher',
  '/api/upload': 'teacher',
  '/api/export': 'teacher',
  '/admin': 'admin',
  '/api/admin': 'admin'
} as const;

// Public routes that don't require authentication
const publicRoutes = [
  '/',
  '/login',
  '/api/auth/login',
  '/api/auth/logout',
  '/api/health'
];

export async function authMiddleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip middleware for public routes
  if (publicRoutes.some(route => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  // Skip middleware for static files and Next.js internals
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/static') ||
    pathname.includes('.') // Files with extensions
  ) {
    return NextResponse.next();
  }

  try {
    // Get user from request
    const user = await getUserFromRequest(request);

    // Check if user is authenticated
    if (!user) {
      // For API routes, return JSON error
      if (pathname.startsWith('/api/')) {
        return NextResponse.json(
          { success: false, error: 'Authentication required' },
          { status: 401 }
        );
      }
      
      // For pages, redirect to login
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Check role-based access
    const requiredRole = getRequiredRole(pathname);
    if (requiredRole && !hasRole(user, requiredRole)) {
      // For API routes, return JSON error
      if (pathname.startsWith('/api/')) {
        return NextResponse.json(
          { success: false, error: 'Insufficient permissions' },
          { status: 403 }
        );
      }
      
      // For pages, redirect to dashboard or show error
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }

    // Add user information to headers for downstream handlers
    const response = NextResponse.next();
    response.headers.set('x-user-id', user.id);
    response.headers.set('x-user-role', user.role);
    response.headers.set('x-user-username', user.username);

    return response;

  } catch (error) {
    console.error('Auth middleware error:', error);
    
    // For API routes, return JSON error
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { success: false, error: 'Authentication error' },
        { status: 500 }
      );
    }
    
    // For pages, redirect to login
    return NextResponse.redirect(new URL('/login', request.url));
  }
}

// Helper function to get required role for a route
function getRequiredRole(pathname: string): 'teacher' | 'admin' | null {
  // Check exact matches first
  if (protectedRoutes[pathname as keyof typeof protectedRoutes]) {
    return protectedRoutes[pathname as keyof typeof protectedRoutes];
  }

  // Check for route prefixes
  for (const [route, role] of Object.entries(protectedRoutes)) {
    if (pathname.startsWith(route)) {
      return role as 'teacher' | 'admin';
    }
  }

  return null;
}

// Session timeout middleware
export async function sessionTimeoutMiddleware(request: NextRequest) {
  // This would typically check session expiration and refresh tokens
  // For now, we rely on JWT expiration
  return NextResponse.next();
}

// CORS middleware for API routes
export function corsMiddleware(request: NextRequest) {
  const response = NextResponse.next();

  // Only apply CORS to API routes
  if (request.nextUrl.pathname.startsWith('/api/')) {
    response.headers.set('Access-Control-Allow-Origin', process.env.ALLOWED_ORIGINS || '*');
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    response.headers.set('Access-Control-Allow-Credentials', 'true');
  }

  return response;
}

// Security headers middleware
export function securityHeadersMiddleware(request: NextRequest) {
  const response = NextResponse.next();

  // Add security headers
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  
  // Add CSP header for production
  if (process.env.NODE_ENV === 'production') {
    response.headers.set(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:;"
    );
  }

  return response;
}

// Main middleware function that combines all middlewares
export async function middleware(request: NextRequest) {
  // Apply security headers
  let response = securityHeadersMiddleware(request);
  
  // Apply CORS for API routes
  if (request.nextUrl.pathname.startsWith('/api/')) {
    response = corsMiddleware(request);
  }

  // Handle preflight requests
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: response.headers });
  }

  // Apply authentication middleware
  return await authMiddleware(request);
}

// Configure which routes the middleware runs on
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder files
     */
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
  ],
};