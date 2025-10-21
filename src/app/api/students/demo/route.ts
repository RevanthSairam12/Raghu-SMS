import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest, hasRole } from '@/lib/auth';
import { ApiResponse } from '@/types';

// Sample student data for demonstration
const DEMO_STUDENTS = [
  {
    id: '1',
    rollNo: '21CS001',
    name: 'Aadhya Sharma',
    branch: 'CSE',
    apaarId: 'APAAR001',
    motherName: 'Priya Sharma',
    motherMobile: '9876543210',
    fatherName: 'Raj Sharma',
    fatherMobile: '9876543211',
    gender: 'Female' as const,
    aadhaarNo: '123456789012',
    dob: '2003-01-15',
    bloodGroup: 'O+',
    studentMobile: '9876543212',
    address: '123 MG Road, Bangalore, Karnataka, 560001',
    mailId: 'aadhya.sharma@email.com',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z'
  },
  {
    id: '2',
    rollNo: '21EC002',
    name: 'Arjun Patel',
    branch: 'ECE',
    apaarId: 'APAAR002',
    motherName: 'Meera Patel',
    motherMobile: '9876543220',
    fatherName: 'Vikram Patel',
    fatherMobile: '9876543221',
    gender: 'Male' as const,
    aadhaarNo: '123456789013',
    dob: '2002-07-22',
    bloodGroup: 'A+',
    studentMobile: '9876543222',
    address: '456 Brigade Road, Bangalore, Karnataka, 560025',
    mailId: 'arjun.patel@email.com',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z'
  },
  {
    id: '3',
    rollNo: '21ME003',
    name: 'Kavya Reddy',
    branch: 'MECH',
    apaarId: 'APAAR003',
    motherName: 'Lakshmi Reddy',
    motherMobile: '9876543230',
    fatherName: 'Kumar Reddy',
    fatherMobile: '9876543231',
    gender: 'Female' as const,
    aadhaarNo: '123456789014',
    dob: '2003-03-10',
    bloodGroup: 'B+',
    studentMobile: '9876543232',
    address: '789 Residency Road, Bangalore, Karnataka, 560040',
    mailId: 'kavya.reddy@email.com',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z'
  },
  {
    id: '4',
    rollNo: '21EE004',
    name: 'Dev Singh',
    branch: 'EEE',
    apaarId: 'APAAR004',
    motherName: 'Sunita Singh',
    motherMobile: '9876543240',
    fatherName: 'Rajesh Singh',
    fatherMobile: '9876543241',
    gender: 'Male' as const,
    aadhaarNo: '123456789015',
    dob: '2002-11-05',
    bloodGroup: 'AB+',
    studentMobile: '9876543242',
    address: '101 Commercial Street, Bangalore, Karnataka, 560012',
    mailId: 'dev.singh@email.com',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z'
  },
  {
    id: '5',
    rollNo: '21CV005',
    name: 'Ananya Kumar',
    branch: 'CIVIL',
    apaarId: 'APAAR005',
    motherName: 'Radha Kumar',
    motherMobile: '9876543250',
    fatherName: 'Suresh Kumar',
    fatherMobile: '9876543251',
    gender: 'Female' as const,
    aadhaarNo: '123456789016',
    dob: '2003-05-18',
    bloodGroup: 'O-',
    studentMobile: '9876543252',
    address: '202 Church Street, Bangalore, Karnataka, 560001',
    mailId: 'ananya.kumar@email.com',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z'
  },
  {
    id: '6',
    rollNo: '21CS006',
    name: 'Rohit Agarwal',
    branch: 'CSE',
    apaarId: 'APAAR006',
    motherName: 'Sita Agarwal',
    motherMobile: '9876543260',
    fatherName: 'Ramesh Agarwal',
    fatherMobile: '9876543261',
    gender: 'Male' as const,
    aadhaarNo: '123456789017',
    dob: '2002-12-30',
    bloodGroup: 'A-',
    studentMobile: '9876543262',
    address: '303 Infantry Road, Bangalore, Karnataka, 560001',
    mailId: 'rohit.agarwal@email.com',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z'
  },
  {
    id: '7',
    rollNo: '21EC007',
    name: 'Priya Nair',
    branch: 'ECE',
    apaarId: 'APAAR007',
    motherName: 'Geetha Nair',
    motherMobile: '9876543270',
    fatherName: 'Krishnan Nair',
    fatherMobile: '9876543271',
    gender: 'Female' as const,
    aadhaarNo: '123456789018',
    dob: '2003-08-14',
    bloodGroup: 'B-',
    studentMobile: '9876543272',
    address: '404 Koramangala, Bangalore, Karnataka, 560034',
    mailId: 'priya.nair@email.com',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z'
  },
  {
    id: '8',
    rollNo: '21ME008',
    name: 'Vikash Gupta',
    branch: 'MECH',
    apaarId: 'APAAR008',
    motherName: 'Rekha Gupta',
    motherMobile: '9876543280',
    fatherName: 'Mohan Gupta',
    fatherMobile: '9876543281',
    gender: 'Male' as const,
    aadhaarNo: '123456789019',
    dob: '2002-04-25',
    bloodGroup: 'AB-',
    studentMobile: '9876543282',
    address: '505 Indiranagar, Bangalore, Karnataka, 560038',
    mailId: 'vikash.gupta@email.com',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z'
  }
];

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
    const rollNo = searchParams.get('rollNo')?.toLowerCase();
    const name = searchParams.get('name')?.toLowerCase();
    const branch = searchParams.get('branch')?.toLowerCase();
    const gender = searchParams.get('gender');
    const bloodGroup = searchParams.get('bloodGroup');

    // Filter students based on search criteria
    let filteredStudents = DEMO_STUDENTS.filter(student => {
      if (rollNo && !student.rollNo.toLowerCase().includes(rollNo)) return false;
      if (name && !student.name.toLowerCase().includes(name)) return false;
      if (branch && !student.branch.toLowerCase().includes(branch)) return false;
      if (gender && student.gender !== gender) return false;
      if (bloodGroup && student.bloodGroup !== bloodGroup) return false;
      return true;
    });

    // Apply pagination
    const totalCount = filteredStudents.length;
    const totalPages = Math.ceil(totalCount / limit);
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedStudents = filteredStudents.slice(startIndex, endIndex);

    return NextResponse.json({
      success: true,
      data: paginatedStudents,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages
      }
    } as ApiResponse);

  } catch (error) {
    console.error('Demo Students API error:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch demo students'
    } as ApiResponse, { status: 500 });
  }
}