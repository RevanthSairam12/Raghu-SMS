import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { 
  SECURITY_CONFIG, 
  RateLimitService, 
  IPSecurityService, 
  SecurityEventLogger, 
  RequestSecurityValidator 
} from '@/lib/security';

// Define sensitive API endpoints
const SENSITIVE_ENDPOINTS = [
  '/api/students',
  '/api/user/settings',
  '/api/admin/',
  '/api/upload/',
  '/api/dashboard'
];

const PUBLIC_ENDPOINTS = [
  '/api/auth/login',
  '/api/auth/me',
  '/api/auth/demo',
  '/_next/',
  '/favicon.ico',
  '/images/',
  '/icons/'
];

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const ip = getClientIP(request);
  const userAgent = request.headers.get('user-agent') || '';

  // Skip middleware for public assets
  if (isPublicAsset(pathname)) {
    return NextResponse.next();
  }

  // Apply security headers to all responses
  const response = NextResponse.next();
  applySecurityHeaders(response);

  // 1. IP Security Check
  if (IPSecurityService.isBlocked(ip)) {
    SecurityEventLogger.logSecurityEvent({
      type: 'unauthorized_access',
      severity: 'high',
      ip,
      userAgent,
      details: { 
        pathname, 
        reason: 'blocked_ip',
        method: request.method 
      }
    });

    return new NextResponse('Access Denied', { 
      status: 403,
      headers: {
        ...SECURITY_CONFIG.SECURITY_HEADERS,
        'Retry-After': '3600' // 1 hour
      }
    });
  }

  // 2. Request Validation
  const validation = RequestSecurityValidator.validateRequest(request);
  if (!validation.valid && validation.risk === 'high') {
    IPSecurityService.reportSuspiciousActivity(ip, 'high');
    
    SecurityEventLogger.logSecurityEvent({
      type: 'suspicious_activity',
      severity: 'high',
      ip,
      userAgent,
      details: { 
        pathname, 
        issues: validation.issues,
        method: request.method 
      }
    });

    return new NextResponse('Suspicious Request Detected', { 
      status: 400,
      headers: SECURITY_CONFIG.SECURITY_HEADERS
    });
  }

  // 3. Rate Limiting
  if (pathname.startsWith('/api/')) {
    const isSensitive = SENSITIVE_ENDPOINTS.some(endpoint => pathname.startsWith(endpoint));
    const isLoginEndpoint = pathname === '/api/auth/login';

    let rateLimitKey = `api_${ip}`;
    let maxRequests = SECURITY_CONFIG.RATE_LIMIT.API_REQUESTS;
    let windowMs = SECURITY_CONFIG.RATE_LIMIT.API_WINDOW;

    // Special rate limiting for login endpoint
    if (isLoginEndpoint) {
      rateLimitKey = `login_${ip}`;
      maxRequests = SECURITY_CONFIG.RATE_LIMIT.LOGIN_ATTEMPTS;
      windowMs = SECURITY_CONFIG.RATE_LIMIT.LOGIN_WINDOW;
    } 
    // Stricter rate limiting for sensitive endpoints
    else if (isSensitive) {
      rateLimitKey = `sensitive_${ip}`;
      maxRequests = SECURITY_CONFIG.RATE_LIMIT.SENSITIVE_API_REQUESTS;
      windowMs = SECURITY_CONFIG.RATE_LIMIT.SENSITIVE_API_WINDOW;
    }

    if (RateLimitService.isRateLimited(rateLimitKey, maxRequests, windowMs)) {
      IPSecurityService.reportSuspiciousActivity(ip, 'medium');
      
      SecurityEventLogger.logSecurityEvent({
        type: 'rate_limit_exceeded',
        severity: isLoginEndpoint ? 'high' : 'medium',
        ip,
        userAgent,
        details: { 
          pathname, 
          rateLimitKey,
          method: request.method 
        }
      });

      const rateLimitInfo = RateLimitService.getRateLimitInfo(rateLimitKey);
      
      return new NextResponse('Rate limit exceeded', {
        status: 429,
        headers: {
          ...SECURITY_CONFIG.SECURITY_HEADERS,
          'X-RateLimit-Limit': maxRequests.toString(),
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': rateLimitInfo.resetTime.toString(),
          'Retry-After': Math.ceil((rateLimitInfo.resetTime - Date.now()) / 1000).toString()
        }
      });
    }

    // Add rate limit headers to response
    const rateLimitInfo = RateLimitService.getRateLimitInfo(rateLimitKey);
    response.headers.set('X-RateLimit-Limit', maxRequests.toString());
    response.headers.set('X-RateLimit-Remaining', rateLimitInfo.remaining.toString());
    response.headers.set('X-RateLimit-Reset', rateLimitInfo.resetTime.toString());
  }

  // 4. CSRF Protection for state-changing operations
  if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(request.method)) {
    const origin = request.headers.get('origin');
    const referer = request.headers.get('referer');
    const host = request.headers.get('host');

    // Check if origin matches expected host (CSRF protection)
    if (origin && host && !origin.includes(host)) {
      IPSecurityService.reportSuspiciousActivity(ip, 'high');
      
      SecurityEventLogger.logSecurityEvent({
        type: 'suspicious_activity',
        severity: 'high',
        ip,
        userAgent,
        details: { 
          pathname, 
          reason: 'csrf_mismatch',
          origin,
          host,
          method: request.method 
        }
      });

      return new NextResponse('Invalid request origin', { 
        status: 403,
        headers: SECURITY_CONFIG.SECURITY_HEADERS
      });
    }
  }

  // 5. Content-Type validation for POST/PUT requests
  if (['POST', 'PUT'].includes(request.method) && pathname.startsWith('/api/')) {
    const contentType = request.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      return new NextResponse('Invalid content type', { 
        status: 400,
        headers: SECURITY_CONFIG.SECURITY_HEADERS
      });
    }
  }

  // Log all API access attempts for comprehensive audit
  if (pathname.startsWith('/api/')) {
    const isPublic = isPublicEndpoint(pathname);
    const isSensitive = SENSITIVE_ENDPOINTS.some(endpoint => pathname.startsWith(endpoint));
    
    SecurityEventLogger.logSecurityEvent({
      type: isPublic ? 'api_access' : (isSensitive ? 'sensitive_api_access' : 'protected_api_access'),
      severity: isSensitive ? 'medium' : 'low',
      ip,
      userAgent,
      details: { 
        pathname, 
        method: request.method,
        contentLength: request.headers.get('content-length'),
        is_public: isPublic,
        is_sensitive: isSensitive,
        referer: request.headers.get('referer'),
        timestamp: new Date()
      }
    });
  }

  return response;
}

function getClientIP(request: NextRequest): string {
  // Try various headers to get the real IP
  const forwarded = request.headers.get('x-forwarded-for');
  const real = request.headers.get('x-real-ip');
  const remote = request.headers.get('x-forwarded-for');

  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  
  if (real) {
    return real.trim();
  }

  if (remote) {
    return remote.split(',')[0].trim();
  }

  // Fallback to connection remote address
  return request.ip || '127.0.0.1';
}

function applySecurityHeaders(response: NextResponse) {
  // Apply all security headers
  Object.entries(SECURITY_CONFIG.SECURITY_HEADERS).forEach(([key, value]) => {
    response.headers.set(key, value);
  });
  
  // Additional security headers
  response.headers.set('X-Powered-By', 'Secure SMS System'); // Hide technology stack
  response.headers.set('Server', 'SecureServer'); // Hide server information
}

function isPublicAsset(pathname: string): boolean {
  const publicAssets = [
    '/_next/',
    '/favicon.ico',
    '/images/',
    '/icons/',
    '/robots.txt',
    '/sitemap.xml'
  ];
  
  return publicAssets.some(asset => pathname.startsWith(asset));
}

function isPublicEndpoint(pathname: string): boolean {
  return PUBLIC_ENDPOINTS.some(endpoint => pathname.startsWith(endpoint));
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};