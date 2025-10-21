import { NextRequest, NextResponse } from 'next/server';
import { connectDatabase, DATABASE_TYPE } from '@/lib/database';
import { Student, RecentAccess } from '@/lib/models';
import { getUserFromRequest, hasRole } from '@/lib/auth';
import { ApiResponse } from '@/types';
import { auditLogger } from '@/lib/audit-logger';
import mysql from 'mysql2/promise';
import { Pool } from 'pg';

export async function GET(
  request: NextRequest, 
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Check authentication and authorization
    const currentUser = await getUserFromRequest(request);
    if (!currentUser || !hasRole(currentUser, 'teacher')) {
      return NextResponse.json({
        success: false,
        error: 'Unauthorized access'
      } as ApiResponse, { status: 401 });
    }

    const { id } = await params;

    // Connect to database
    await connectDatabase();

    let student: any = null;

    // Query based on database type
    switch (DATABASE_TYPE) {
      case 'mongodb':
        student = await Student.findById(id).select('-__v').lean();
        if (student) {
          // Track recent access
          await RecentAccess.findOneAndUpdate(
            { userId: currentUser.id, studentId: id },
            { accessedAt: new Date() },
            { upsert: true, new: true }
          );
        }
        break;

      case 'mysql':
        const mysqlPool = await connectDatabase() as mysql.Pool;
        const [mysqlRows] = await mysqlPool.execute(`
          SELECT 
            id, roll_no as rollNo, name, branch, apaar_id as apaarId,
            mother_name as motherName, mother_mobile as motherMobile,
            father_name as fatherName, father_mobile as fatherMobile,
            gender, aadhaar_no as aadhaarNo, dob, blood_group as bloodGroup,
            student_mobile as studentMobile, address, mail_id as mailId,
            created_at as createdAt, updated_at as updatedAt
          FROM students WHERE id = ?
        `, [id]);
        student = (mysqlRows as any[])[0] || null;
        break;

      case 'postgresql':
        const pgPool = await connectDatabase() as Pool;
        const pgResult = await pgPool.query(`
          SELECT 
            id, roll_no as "rollNo", name, branch, apaar_id as "apaarId",
            mother_name as "motherName", mother_mobile as "motherMobile",
            father_name as "fatherName", father_mobile as "fatherMobile",
            gender, aadhaar_no as "aadhaarNo", dob, blood_group as "bloodGroup",
            student_mobile as "studentMobile", address, mail_id as "mailId",
            created_at as "createdAt", updated_at as "updatedAt"
          FROM students WHERE id = $1
        `, [id]);
        student = pgResult.rows[0] || null;
        break;
    }

    if (!student) {
      // Log failed student access
      await auditLogger.logDataAccess({
        user: currentUser,
        resource: 'student',
        resourceId: id,
        action: 'view_details',
        success: false,
        errorMessage: 'Student not found',
        ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
      });
      
      return NextResponse.json({
        success: false,
        error: 'Student not found'
      } as ApiResponse, { status: 404 });
    }

    // Log successful student data access
    await auditLogger.logDataAccess({
      user: currentUser,
      resource: 'student',
      resourceId: id,
      action: 'view_details',
      details: {
        studentRollNo: student.rollNo,
        studentName: student.name,
        studentBranch: student.branch
      },
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    });

    return NextResponse.json({
      success: true,
      data: student
    } as ApiResponse);

  } catch (error) {
    console.error('Student detail API error:', error);
    
    // Log failed access attempt
    try {
      const currentUser = await getUserFromRequest(request);
      const { id } = await params;
      if (currentUser) {
        await auditLogger.logDataAccess({
          user: currentUser,
          resource: 'student',
          resourceId: id,
          action: 'view_details',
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
      error: 'Failed to fetch student details'
    } as ApiResponse, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest, 
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Check authentication and authorization
    const currentUser = await getUserFromRequest(request);
    if (!currentUser || !hasRole(currentUser, 'teacher')) {
      return NextResponse.json({
        success: false,
        error: 'Unauthorized access'
      } as ApiResponse, { status: 401 });
    }

    const { id } = await params;
    const updateData = await request.json();

    // Validate required fields
    const requiredFields = [
      'rollNo', 'name', 'branch', 'apaarId', 'motherName', 'motherMobile',
      'fatherName', 'fatherMobile', 'gender', 'aadhaarNo', 'dob', 'bloodGroup',
      'address', 'mailId'
    ];

    for (const field of requiredFields) {
      if (!updateData[field]) {
        return NextResponse.json({
          success: false,
          error: `${field} is required`
        } as ApiResponse, { status: 400 });
      }
    }

    // Validate specific formats
    if (!/^[6-9]\d{9}$/.test(updateData.motherMobile)) {
      return NextResponse.json({
        success: false,
        error: 'Invalid mother mobile number format'
      } as ApiResponse, { status: 400 });
    }

    if (!/^[6-9]\d{9}$/.test(updateData.fatherMobile)) {
      return NextResponse.json({
        success: false,
        error: 'Invalid father mobile number format'
      } as ApiResponse, { status: 400 });
    }

    if (updateData.studentMobile && !/^[6-9]\d{9}$/.test(updateData.studentMobile)) {
      return NextResponse.json({
        success: false,
        error: 'Invalid student mobile number format'
      } as ApiResponse, { status: 400 });
    }

    if (!/^\d{12}$/.test(updateData.aadhaarNo)) {
      return NextResponse.json({
        success: false,
        error: 'Invalid Aadhaar number format'
      } as ApiResponse, { status: 400 });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updateData.mailId)) {
      return NextResponse.json({
        success: false,
        error: 'Invalid email format'
      } as ApiResponse, { status: 400 });
    }

    // Connect to database
    await connectDatabase();

    let updatedStudent: any = null;

    // Update based on database type
    switch (DATABASE_TYPE) {
      case 'mongodb':
        updatedStudent = await Student.findByIdAndUpdate(
          id,
          { ...updateData, updatedAt: new Date() },
          { new: true, runValidators: true }
        ).select('-__v').lean();
        break;

      case 'mysql':
        const mysqlPool = await connectDatabase() as mysql.Pool;
        await mysqlPool.execute(`
          UPDATE students SET 
            roll_no = ?, name = ?, branch = ?, apaar_id = ?,
            mother_name = ?, mother_mobile = ?, father_name = ?, father_mobile = ?,
            gender = ?, aadhaar_no = ?, dob = ?, blood_group = ?,
            student_mobile = ?, address = ?, mail_id = ?, updated_at = NOW()
          WHERE id = ?
        `, [
          updateData.rollNo, updateData.name, updateData.branch, updateData.apaarId,
          updateData.motherName, updateData.motherMobile, updateData.fatherName, updateData.fatherMobile,
          updateData.gender, updateData.aadhaarNo, updateData.dob, updateData.bloodGroup,
          updateData.studentMobile || null, updateData.address, updateData.mailId, id
        ]);

        // Fetch updated student
        const [updatedRows] = await mysqlPool.execute(`
          SELECT 
            id, roll_no as rollNo, name, branch, apaar_id as apaarId,
            mother_name as motherName, mother_mobile as motherMobile,
            father_name as fatherName, father_mobile as fatherMobile,
            gender, aadhaar_no as aadhaarNo, dob, blood_group as bloodGroup,
            student_mobile as studentMobile, address, mail_id as mailId,
            created_at as createdAt, updated_at as updatedAt
          FROM students WHERE id = ?
        `, [id]);
        updatedStudent = (updatedRows as any[])[0];
        break;

      case 'postgresql':
        const pgPool = await connectDatabase() as Pool;
        const pgResult = await pgPool.query(`
          UPDATE students SET 
            roll_no = $1, name = $2, branch = $3, apaar_id = $4,
            mother_name = $5, mother_mobile = $6, father_name = $7, father_mobile = $8,
            gender = $9, aadhaar_no = $10, dob = $11, blood_group = $12,
            student_mobile = $13, address = $14, mail_id = $15, updated_at = CURRENT_TIMESTAMP
          WHERE id = $16
          RETURNING 
            id, roll_no as "rollNo", name, branch, apaar_id as "apaarId",
            mother_name as "motherName", mother_mobile as "motherMobile",
            father_name as "fatherName", father_mobile as "fatherMobile",
            gender, aadhaar_no as "aadhaarNo", dob, blood_group as "bloodGroup",
            student_mobile as "studentMobile", address, mail_id as "mailId",
            created_at as "createdAt", updated_at as "updatedAt"
        `, [
          updateData.rollNo, updateData.name, updateData.branch, updateData.apaarId,
          updateData.motherName, updateData.motherMobile, updateData.fatherName, updateData.fatherMobile,
          updateData.gender, updateData.aadhaarNo, updateData.dob, updateData.bloodGroup,
          updateData.studentMobile || null, updateData.address, updateData.mailId, id
        ]);
        updatedStudent = pgResult.rows[0];
        break;
    }

    if (!updatedStudent) {
      // Log failed student update
      await auditLogger.logDataAccess({
        user: currentUser,
        resource: 'student',
        resourceId: id,
        action: 'update_details',
        success: false,
        errorMessage: 'Student not found or update failed',
        ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
      });
      
      return NextResponse.json({
        success: false,
        error: 'Student not found or update failed'
      } as ApiResponse, { status: 404 });
    }

    // Log successful student update
    await auditLogger.logDataAccess({
      user: currentUser,
      resource: 'student',
      resourceId: id,
      action: 'update_details',
      details: {
        studentRollNo: updatedStudent.rollNo,
        studentName: updatedStudent.name,
        studentBranch: updatedStudent.branch,
        updatedFields: Object.keys(updateData)
      },
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    });

    return NextResponse.json({
      success: true,
      data: updatedStudent,
      message: 'Student updated successfully'
    } as ApiResponse);

  } catch (error) {
    console.error('Student update API error:', error);
    
    // Log failed update attempt
    try {
      const currentUser = await getUserFromRequest(request);
      const { id } = await params;
      if (currentUser) {
        await auditLogger.logDataAccess({
          user: currentUser,
          resource: 'student',
          resourceId: id,
          action: 'update_details',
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
      error: 'Failed to update student'
    } as ApiResponse, { status: 500 });
  }
}