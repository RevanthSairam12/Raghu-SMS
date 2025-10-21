import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { getUserFromRequest, hasRole } from '@/lib/auth';
import { ApiResponse, StudentSearchFilters, PaginationParams } from '@/types';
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

    const { searchParams } = new URL(request.url);
    
    // Extract pagination parameters
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100); // Max 100 per page
    const sortBy = searchParams.get('sortBy') || 'name';
    const sortOrder = (searchParams.get('sortOrder') || 'asc') as 'asc' | 'desc';
    
    // Extract search filters
    const filters: StudentSearchFilters = {
      rollNo: searchParams.get('rollNo') || undefined,
      name: searchParams.get('name') || undefined,
      branch: searchParams.get('branch') || undefined,
      apaarId: searchParams.get('apaarId') || undefined,
      gender: searchParams.get('gender') || undefined,
      bloodGroup: searchParams.get('bloodGroup') || undefined,
    };

    // Handle date range filters
    const dobFromStr = searchParams.get('dobFrom');
    const dobToStr = searchParams.get('dobTo');
    if (dobFromStr) filters.dobFrom = new Date(dobFromStr);
    if (dobToStr) filters.dobTo = new Date(dobToStr);

    // Build Supabase query
    let query = supabaseAdmin
      .from('students')
      .select(`
        id,
        roll_no,
        name,
        branch,
        apaar_id,
        mother_name,
        mother_mobile,
        father_name,
        father_mobile,
        gender,
        aadhaar_no,
        dob,
        blood_group,
        student_mobile,
        address,
        mail_id,
        created_at,
        updated_at
      `, { count: 'exact' });

    // Apply filters
    if (filters.rollNo) {
      query = query.ilike('roll_no', `%${filters.rollNo}%`);
    }
    if (filters.name) {
      query = query.ilike('name', `%${filters.name}%`);
    }
    if (filters.branch) {
      query = query.ilike('branch', `%${filters.branch}%`);
    }
    if (filters.apaarId) {
      query = query.ilike('apaar_id', `%${filters.apaarId}%`);
    }
    if (filters.gender) {
      query = query.eq('gender', filters.gender);
    }
    if (filters.bloodGroup) {
      query = query.eq('blood_group', filters.bloodGroup);
    }
    if (filters.dobFrom) {
      query = query.gte('dob', filters.dobFrom.toISOString().split('T')[0]);
    }
    if (filters.dobTo) {
      query = query.lte('dob', filters.dobTo.toISOString().split('T')[0]);
    }

    // Apply sorting and pagination
    const offset = (page - 1) * limit;
    query = query.order(sortBy === 'rollNo' ? 'roll_no' : sortBy, { ascending: sortOrder === 'asc' });
    query = query.range(offset, offset + limit - 1);

    const { data: students, error, count } = await query;

    if (error) {
      throw error;
    }

    const totalCount = count || 0;
    const totalPages = Math.ceil(totalCount / limit);

    // Transform data to match expected format
    const transformedStudents = students?.map(student => ({
      id: student.id,
      rollNo: student.roll_no,
      name: student.name,
      branch: student.branch,
      apaarId: student.apaar_id,
      motherName: student.mother_name,
      motherMobile: student.mother_mobile,
      fatherName: student.father_name,
      fatherMobile: student.father_mobile,
      gender: student.gender,
      aadhaarNo: student.aadhaar_no,
      dob: student.dob,
      bloodGroup: student.blood_group,
      studentMobile: student.student_mobile,
      address: student.address,
      mailId: student.mail_id,
      createdAt: student.created_at,
      updatedAt: student.updated_at
    })) || [];

    // Log student data access
    await auditLogger.logDataAccess({
      user: currentUser,
      resource: 'students',
      action: 'search_list',
      details: {
        filters: Object.keys(filters).length > 0 ? filters : null,
        page,
        limit,
        resultCount: transformedStudents.length,
        totalCount
      },
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    });

    return NextResponse.json({
      success: true,
      data: transformedStudents,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages
      }
    } as ApiResponse);

  } catch (error) {
    console.error('Students API error:', error);
    
    // Log failed access attempt
    try {
      const currentUser = await getUserFromRequest(request);
      if (currentUser) {
        await auditLogger.logDataAccess({
          user: currentUser,
          resource: 'students',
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
      error: 'Failed to fetch students'
    } as ApiResponse, { status: 500 });
  }
}