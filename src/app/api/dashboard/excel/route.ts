import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest, hasRole } from '@/lib/auth';
import { getStudentStats } from '@/lib/excel-data-service';
import { ApiResponse } from '@/types';
import { auditLogger } from '@/lib/audit-logger';

export async function GET(request: NextRequest) {
  try {
    // Check authentication and authorization
    const currentUser = await getUserFromRequest(request);
    if (!currentUser || !hasRole(currentUser, 'teacher')) {
      return NextResponse.json({
        success: false,
        error: 'Unauthorized access'
      } as ApiResponse, { status: 401 });
    }

    console.log('Excel Dashboard API - Getting statistics from Excel file');

    // Get statistics from Excel file
    const stats = getStudentStats();

    console.log('Excel Dashboard API - Stats:', stats);

    // Log Excel dashboard data access
    await auditLogger.logDataAccess({
      user: currentUser,
      resource: 'dashboard_excel',
      action: 'view_analytics',
      details: {
        totalStudents: stats.total,
        branchCount: stats.byBranch.length,
        source: 'excel_file'
      },
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    });

    return NextResponse.json({
      success: true,
      data: {
        totalStudents: stats.total,
        branchStats: stats.byBranch,
        genderStats: stats.byGender,
        bloodGroupStats: stats.byBloodGroup,
        recentStudents: [], // We can implement this if needed
        lastUpdated: new Date().toISOString()
      }
    } as ApiResponse);

  } catch (error) {
    console.error('Excel Dashboard API error:', error);
    
    // Log failed access attempt
    try {
      const currentUser = await getUserFromRequest(request);
      if (currentUser) {
        await auditLogger.logDataAccess({
          user: currentUser,
          resource: 'dashboard_excel',
          action: 'view_analytics',
          success: false,
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
          ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
        });
      }
    } catch (auditError) {
      console.error('Audit logging failed:', auditError);
    }
    
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch dashboard data from Excel file'
    } as ApiResponse, { status: 500 });
  }
}