import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest, hasRole } from '@/lib/auth';
import { searchStudents } from '@/lib/excel-data-service';
import { ApiResponse } from '@/types';
import { auditLogger } from '@/lib/audit-logger';
import { securityLogger } from '@/lib/security-logger';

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

    const { searchParams } = new URL(request.url);
    
    // Extract pagination parameters
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);
    
    // Extract search filters
    const filters = {
      rollNo: searchParams.get('rollNo') || undefined,
      name: searchParams.get('name') || undefined,
      branch: searchParams.get('branch') || undefined,
      gender: searchParams.get('gender') || undefined,
      bloodGroup: searchParams.get('bloodGroup') || undefined,
      page,
      limit
    };

    // Remove undefined values
    const cleanFilters = Object.fromEntries(
      Object.entries(filters).filter(([_, v]) => v !== undefined)
    );

    console.log('Excel API - Search filters:', cleanFilters);

    // Search students from Excel file
    const result = searchStudents(cleanFilters);

    console.log(`Excel API - Found ${result.total} students, returning ${result.students.length}`);

    // Log Excel student data access (audit)
    await auditLogger.logDataAccess({
      user: currentUser,
      resource: 'students_excel',
      action: 'search_list',
      details: {
        filters: cleanFilters,
        resultCount: result.students.length,
        totalCount: result.total
      },
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    });
    
    // Log comprehensive security event for student data access
    await securityLogger.logDataAccess(request, currentUser, {
      resource: 'student_database',
      action: 'search_students',
      searchTerms: Object.entries(cleanFilters)
        .filter(([key, value]) => value && key !== 'page' && key !== 'limit')
        .map(([key, value]) => `${key}:${value}`)
        .join(', '),
      filters: cleanFilters,
      resultsCount: result.students.length
    });
    
    // Log search activity separately if there are search terms
    const hasSearchTerms = Object.keys(cleanFilters).some(key => 
      key !== 'page' && key !== 'limit' && cleanFilters[key]
    );
    
    if (hasSearchTerms) {
      await securityLogger.logSearch(request, currentUser, {
        searchType: 'student_search',
        query: JSON.stringify(cleanFilters),
        filters: cleanFilters,
        resultsCount: result.students.length
      });
    }

    return NextResponse.json({
      success: true,
      data: result.students,
      pagination: {
        page: result.page,
        limit,
        total: result.total,
        totalPages: result.totalPages
      }
    } as ApiResponse);

  } catch (error) {
    console.error('Excel Students API error:', error);
    
    // Log failed access attempt
    try {
      const currentUser = await getUserFromRequest(request);
      if (currentUser) {
        await auditLogger.logDataAccess({
          user: currentUser,
          resource: 'students_excel',
          action: 'search_list',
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
      error: 'Failed to fetch students from Excel file'
    } as ApiResponse, { status: 500 });
  }
}