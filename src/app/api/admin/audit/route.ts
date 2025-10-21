import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { auditLogger } from '@/lib/audit-logger';

async function checkAdminAuth(request: NextRequest) {
  try {
    // Check if user is authenticated and is admin
    const authResponse = await fetch(`${request.nextUrl.origin}/api/auth/me`, {
      headers: {
        cookie: request.headers.get('cookie') || '',
      },
    });

    if (!authResponse.ok) {
      return null;
    }

    const authData = await authResponse.json();
    const user = authData.data?.user;

    // Check if user is admin
    if (!user || user.role !== 'admin') {
      return null;
    }

    return user;
  } catch (error) {
    console.error('Admin auth check failed:', error);
    return null;
  }
}

export async function GET(request: NextRequest) {
  try {
    // Check admin authorization
    const user = await checkAdminAuth(request);
    if (!user) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Unauthorized. Admin access required.',
          data: null 
        }, 
        { status: 403 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const action = searchParams.get('action');

    if (action === 'stats') {
      // Get audit statistics
      const startDate = searchParams.get('startDate') ? new Date(searchParams.get('startDate')!) : undefined;
      const endDate = searchParams.get('endDate') ? new Date(searchParams.get('endDate')!) : undefined;

      const stats = await auditLogger.getStatsForAdmin({ startDate, endDate });

      return NextResponse.json({
        success: true,
        data: stats
      });
    }

    // Get audit logs with filters
    const filters = {
      startDate: searchParams.get('startDate') ? new Date(searchParams.get('startDate')!) : undefined,
      endDate: searchParams.get('endDate') ? new Date(searchParams.get('endDate')!) : undefined,
      userId: searchParams.get('userId') || undefined,
      userEmail: searchParams.get('userEmail') || undefined,
      userRole: searchParams.get('userRole') || undefined,
      action: searchParams.get('action') || undefined,
      resource: searchParams.get('resource') || undefined,
      resourceId: searchParams.get('resourceId') || undefined,
      success: searchParams.get('success') ? searchParams.get('success') === 'true' : undefined,
      page: parseInt(searchParams.get('page') || '1'),
      limit: parseInt(searchParams.get('limit') || '50')
    };

    const result = await auditLogger.getLogs(filters);

    return NextResponse.json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('Audit API error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error',
        data: null 
      }, 
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Check admin authorization
    const user = await checkAdminAuth(request);
    if (!user) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Unauthorized. Admin access required.',
          data: null 
        }, 
        { status: 403 }
      );
    }

    const body = await request.json();
    const { action, filters } = body;

    if (action === 'export') {
      // Export audit logs as CSV
      const result = await auditLogger.getLogs({
        ...filters,
        limit: 10000 // Large limit for export
      });

      const csvHeaders = [
        'Timestamp',
        'User Email',
        'User Role',
        'Action',
        'Resource',
        'Resource ID',
        'IP Address',
        'Success',
        'Details'
      ];

      const csvRows = result.logs.map(log => [
        log.timestamp.toISOString(),
        log.userEmail,
        log.userRole,
        log.action,
        log.resource,
        log.resourceId || '',
        log.ipAddress || '',
        log.success ? 'Yes' : 'No',
        log.details ? JSON.stringify(log.details) : ''
      ]);

      const csvContent = [csvHeaders, ...csvRows]
        .map(row => row.map(field => `"${String(field).replace(/"/g, '""')}"`).join(','))
        .join('\n');

      return new NextResponse(csvContent, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="audit-logs-${new Date().toISOString().split('T')[0]}.csv"`
        }
      });
    }

    return NextResponse.json(
      { 
        success: false, 
        error: 'Invalid action',
        data: null 
      }, 
      { status: 400 }
    );

  } catch (error) {
    console.error('Audit export error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error',
        data: null 
      }, 
      { status: 500 }
    );
  }
}