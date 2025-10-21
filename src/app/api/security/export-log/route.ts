import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/auth';
import { securityLogger } from '@/lib/security-logger';
import { ApiResponse } from '@/types';

export async function POST(request: NextRequest) {
  try {
    const currentUser = await getUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({
        success: false,
        error: 'Unauthorized access'
      } as ApiResponse, { status: 401 });
    }

    const { exportType, format, filters, itemCount, fileSize } = await request.json();

    // Log the export/download activity
    await securityLogger.logExportDownload(request, currentUser, {
      type: 'export',
      format: format || 'csv',
      resource: exportType || 'security_events',
      itemCount: itemCount,
      fileSize: fileSize
    });

    // Log additional details for sensitive exports
    if (exportType === 'security_events') {
      await securityLogger.logEvent(request, {
        eventType: 'sensitive_data_export',
        severity: 'high',
        user: currentUser,
        details: {
          export_type: exportType,
          format,
          filters_applied: filters,
          admin_action: true,
          export_reason: 'security_audit'
        }
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Export activity logged'
    } as ApiResponse);

  } catch (error) {
    console.error('Export logging error:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to log export activity'
    } as ApiResponse, { status: 500 });
  }
}