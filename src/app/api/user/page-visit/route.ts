import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest, getClientIP } from '@/lib/auth';
import { ApiResponse } from '@/types';
import { auditLogger } from '@/lib/audit-logger';
import { supabaseAdmin } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    const currentUser = await getUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({
        success: false,
        error: 'Unauthorized access'
      } as ApiResponse, { status: 401 });
    }

    const { page } = await request.json();

    if (!page) {
      return NextResponse.json({
        success: false,
        error: 'Page parameter is required'
      } as ApiResponse, { status: 400 });
    }

    // Log page visit to audit_logs
    await auditLogger.logPageVisit({
      user: currentUser,
      page,
      ipAddress: getClientIP(request),
      userAgent: request.headers.get('user-agent') || undefined
    });
    
    // Log to security_logs for page visits to sensitive areas
    const sensitivePages = ['security', 'admin', 'settings', 'students'];
    const isSensitivePage = sensitivePages.some(p => page.includes(p));
    
    if (isSensitivePage) {
      try {
        await supabaseAdmin.from('security_logs').insert({
          event_type: 'page_access',
          severity_level: page.includes('admin') ? 'medium' : 'low',
          ip_address: getClientIP(request),
          user_agent: request.headers.get('user-agent') || '',
          event_details: {
            page,
            user: currentUser.username,
            role: currentUser.role,
            access_time: new Date().toISOString()
          }
        });
      } catch (securityLogError) {
        console.error('Failed to log page access security event:', securityLogError);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Page visit logged'
    } as ApiResponse);

  } catch (error) {
    console.error('Page visit logging error:', error);
    // Don't return error to avoid breaking the main app functionality
    return NextResponse.json({
      success: false,
      error: 'Failed to log page visit'
    } as ApiResponse, { status: 200 }); // Return 200 to not break the flow
  }
}