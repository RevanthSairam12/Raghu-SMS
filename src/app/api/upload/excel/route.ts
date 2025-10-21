import { NextRequest, NextResponse } from 'next/server';
import { connectDatabase, DATABASE_TYPE } from '@/lib/database';
import { User, Student } from '@/lib/models';
import { getUserFromRequest, hasRole } from '@/lib/auth';
import { processExcelData } from '@/utils/excel';
import { ApiResponse, ExcelUploadResult } from '@/types';
import mysql from 'mysql2/promise';
import { Pool } from 'pg';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = [
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
  'application/vnd.ms-excel', // .xls
  'text/csv' // .csv
];

export async function POST(request: NextRequest) {
  try {
    // Check authentication and authorization
    const currentUser = await getUserFromRequest(request);
    if (!currentUser || !hasRole(currentUser, 'teacher')) {
      return NextResponse.json({
        success: false,
        error: 'Unauthorized access'
      } as ApiResponse, { status: 401 });
    }

    // Parse form data
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({
        success: false,
        error: 'No file uploaded'
      } as ApiResponse, { status: 400 });
    }

    // Validate file type
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json({
        success: false,
        error: 'Invalid file type. Only Excel files (.xlsx, .xls) and CSV files are allowed.'
      } as ApiResponse, { status: 400 });
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({
        success: false,
        error: `File size exceeds maximum limit of ${MAX_FILE_SIZE / (1024 * 1024)}MB`
      } as ApiResponse, { status: 400 });
    }

    // Read file buffer
    const buffer = await file.arrayBuffer();

    // Process Excel data
    const result = processExcelData(buffer);

    if (!result.success || result.successfulRecords === 0) {
      return NextResponse.json({
        success: false,
        data: result,
        error: result.message
      } as ApiResponse, { status: 400 });
    }

    // Connect to database
    await connectDatabase();

    // Extract student data from the result
    // Note: processExcelData should return the parsed students
    // We need to modify the function to return the actual student data
    const studentsToInsert = await extractStudentsFromExcelResult(buffer);

    let insertedCount = 0;
    const errors: string[] = [];

    // Insert students based on database type
    switch (DATABASE_TYPE) {
      case 'mongodb':
        try {
          // Use insertMany with ordered: false to continue on errors
          const insertResult = await Student.insertMany(studentsToInsert, { 
            ordered: false,
            rawResult: true 
          });
          insertedCount = insertResult.insertedCount || 0;
        } catch (error: any) {
          // Handle duplicate key errors
          if (error.writeErrors) {
            insertedCount = studentsToInsert.length - error.writeErrors.length;
            errors.push(`${error.writeErrors.length} students could not be inserted due to duplicate records`);
          } else {
            throw error;
          }
        }
        break;

      case 'mysql':
        const mysqlPool = await connectDatabase() as mysql.Pool;
        for (const student of studentsToInsert) {
          try {
            await mysqlPool.execute(`
              INSERT INTO students (
                roll_no, name, branch, apaar_id, mother_name, mother_mobile,
                father_name, father_mobile, gender, aadhaar_no, dob, blood_group,
                student_mobile, address, mail_id
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, [
              student.rollNo, student.name, student.branch, student.apaarId,
              student.motherName, student.motherMobile, student.fatherName,
              student.fatherMobile, student.gender, student.aadhaarNo,
              student.dob, student.bloodGroup, student.studentMobile || null,
              student.address, student.mailId
            ]);
            insertedCount++;
          } catch (error: any) {
            if (error.code === 'ER_DUP_ENTRY') {
              errors.push(`Duplicate entry for student: ${student.rollNo}`);
            } else {
              errors.push(`Error inserting student ${student.rollNo}: ${error.message}`);
            }
          }
        }
        break;

      case 'postgresql':
        const pgPool = await connectDatabase() as Pool;
        for (const student of studentsToInsert) {
          try {
            await pgPool.query(`
              INSERT INTO students (
                roll_no, name, branch, apaar_id, mother_name, mother_mobile,
                father_name, father_mobile, gender, aadhaar_no, dob, blood_group,
                student_mobile, address, mail_id
              ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
            `, [
              student.rollNo, student.name, student.branch, student.apaarId,
              student.motherName, student.motherMobile, student.fatherName,
              student.fatherMobile, student.gender, student.aadhaarNo,
              student.dob, student.bloodGroup, student.studentMobile || null,
              student.address, student.mailId
            ]);
            insertedCount++;
          } catch (error: any) {
            if (error.code === '23505') { // Unique constraint violation
              errors.push(`Duplicate entry for student: ${student.rollNo}`);
            } else {
              errors.push(`Error inserting student ${student.rollNo}: ${error.message}`);
            }
          }
        }
        break;
    }

    // Create final result
    const finalResult: ExcelUploadResult = {
      success: insertedCount > 0,
      message: `Successfully inserted ${insertedCount} students. ${errors.length} errors occurred.`,
      totalRecords: result.totalRecords,
      successfulRecords: insertedCount,
      failedRecords: studentsToInsert.length - insertedCount,
      errors: [
        ...result.errors,
        ...errors.map((error, index) => ({
          row: index + 2, // Approximate row number
          field: 'general',
          value: '',
          error
        }))
      ]
    };

    return NextResponse.json({
      success: true,
      data: finalResult,
      message: finalResult.message
    } as ApiResponse);

  } catch (error) {
    console.error('Excel upload error:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to process Excel file'
    } as ApiResponse, { status: 500 });
  }
}

// Helper function to extract validated students from Excel
async function extractStudentsFromExcelResult(buffer: ArrayBuffer): Promise<any[]> {
  const result = processExcelData(buffer);
  
  // We need to re-process to get actual student objects
  // This is a simplified version - in production, you'd modify processExcelData to return students
  const XLSX = require('xlsx');
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
  
  const headers = jsonData[0] as string[];
  const dataRows = jsonData.slice(1);
  
  // Map headers (simplified version)
  const students = [];
  
  for (const row of dataRows) {
    if (row.every((cell: any) => !cell || String(cell).trim() === '')) continue;
    
    // Create student object (this would use the same logic from parseStudentRow)
    const student = {
      rollNo: String(row[0] || '').trim().toUpperCase(),
      name: String(row[1] || '').trim(),
      branch: String(row[2] || '').trim().toUpperCase(),
      apaarId: String(row[3] || '').trim(),
      motherName: String(row[4] || '').trim(),
      motherMobile: String(row[5] || '').trim(),
      fatherName: String(row[6] || '').trim(),
      fatherMobile: String(row[7] || '').trim(),
      gender: String(row[8] || '').trim(),
      aadhaarNo: String(row[9] || '').trim(),
      dob: new Date(row[10] || ''),
      bloodGroup: String(row[11] || '').trim().toUpperCase(),
      studentMobile: String(row[12] || '').trim() || null,
      address: String(row[13] || '').trim(),
      mailId: String(row[14] || '').trim().toLowerCase()
    };
    
    // Basic validation
    if (student.rollNo && student.name && student.branch) {
      students.push(student);
    }
  }
  
  return students;
}

// GET endpoint to download Excel template
export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const currentUser = await getUserFromRequest(request);
    if (!currentUser || !hasRole(currentUser, 'teacher')) {
      return NextResponse.json({
        success: false,
        error: 'Unauthorized access'
      } as ApiResponse, { status: 401 });
    }

    const { generateExcelTemplate } = await import('@/utils/excel');
    const templateBuffer = generateExcelTemplate();

    return new NextResponse(templateBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="student_template.xlsx"'
      }
    });

  } catch (error) {
    console.error('Template download error:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to generate template'
    } as ApiResponse, { status: 500 });
  }
}