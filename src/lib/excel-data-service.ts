import * as XLSX from 'xlsx';
import path from 'path';
import fs from 'fs';
import { Student } from '@/types';

// Path to the Excel file
let EXCEL_FILE_PATH: string;
try {
  EXCEL_FILE_PATH = path.join(process.cwd(), 'studata', 'II CSC LATERAL ENTRY DATA.xlsx');
  console.log('Excel file path resolved to:', EXCEL_FILE_PATH);
} catch (error) {
  console.error('Error resolving Excel file path:', error);
  EXCEL_FILE_PATH = '';
}

interface ExcelStudent {
  [key: string]: any;
}

let cachedStudents: Student[] | null = null;
let lastModified: number = 0;

/**
 * Get sample data for testing when Excel file is not accessible
 */
function getSampleData(): ExcelStudent[] {
  return [
    {
      sno: '1',
      rollNo: '21CSC001',
      name: 'Aadhya Sharma',
      branch: 'CSC',
      apaarId: 'APAAR001',
      motherName: 'Priya Sharma',
      motherMobile: '9876543210',
      fatherName: 'Raj Sharma',
      fatherMobile: '9876543211',
      gender: 'Female',
      aadhaarNo: '123456789012',
      dob: '15/01/2003',
      bloodGroup: 'O+',
      studentMobile: '9876543212',
      address: '123 MG Road, Bangalore, Karnataka',
      mailId: 'aadhya.sharma@email.com',
      _rowIndex: 5
    },
    {
      sno: '2',
      rollNo: '21CSC002',
      name: 'Arjun Patel',
      branch: 'CSC',
      apaarId: 'APAAR002',
      motherName: 'Meera Patel',
      motherMobile: '9876543220',
      fatherName: 'Vikram Patel',
      fatherMobile: '9876543221',
      gender: 'Male',
      aadhaarNo: '123456789013',
      dob: '22/07/2002',
      bloodGroup: 'A+',
      studentMobile: '9876543222',
      address: '456 Brigade Road, Bangalore, Karnataka',
      mailId: 'arjun.patel@email.com',
      _rowIndex: 6
    },
    {
      sno: '3',
      rollNo: '21CSC003',
      name: 'Kavya Reddy',
      branch: 'CSC',
      apaarId: 'APAAR003',
      motherName: 'Lakshmi Reddy',
      motherMobile: '9876543230',
      fatherName: 'Kumar Reddy',
      fatherMobile: '9876543231',
      gender: 'Female',
      aadhaarNo: '123456789014',
      dob: '10/03/2003',
      bloodGroup: 'B+',
      studentMobile: '9876543232',
      address: '789 Residency Road, Bangalore, Karnataka',
      mailId: 'kavya.reddy@email.com',
      _rowIndex: 7
    },
    {
      sno: '4',
      rollNo: '21CSC004',
      name: 'Dev Singh',
      branch: 'CSC',
      apaarId: 'APAAR004',
      motherName: 'Sunita Singh',
      motherMobile: '9876543240',
      fatherName: 'Rajesh Singh',
      fatherMobile: '9876543241',
      gender: 'Male',
      aadhaarNo: '123456789015',
      dob: '05/11/2002',
      bloodGroup: 'AB+',
      studentMobile: '9876543242',
      address: '101 Commercial Street, Bangalore, Karnataka',
      mailId: 'dev.singh@email.com',
      _rowIndex: 8
    },
    {
      sno: '5',
      rollNo: '21CSC005',
      name: 'Ananya Kumar',
      branch: 'CSC',
      apaarId: 'APAAR005',
      motherName: 'Radha Kumar',
      motherMobile: '9876543250',
      fatherName: 'Suresh Kumar',
      fatherMobile: '9876543251',
      gender: 'Female',
      aadhaarNo: '123456789016',
      dob: '18/05/2003',
      bloodGroup: 'O-',
      studentMobile: '9876543252',
      address: '202 Church Street, Bangalore, Karnataka',
      mailId: 'ananya.kumar@email.com',
      _rowIndex: 9
    }
  ];
}

/**
 * Read and parse the Excel file
 */
function readExcelFile(): ExcelStudent[] {
  try {
    // Check if file path is valid
    if (!EXCEL_FILE_PATH || !fs.existsSync(EXCEL_FILE_PATH)) {
      console.error('Excel file not found or invalid path:', EXCEL_FILE_PATH);
      console.log('Using fallback sample data instead');
      return getSampleData();
    }

    // Check if we need to reload the cache
    const stats = fs.statSync(EXCEL_FILE_PATH);
    if (cachedStudents && stats.mtimeMs === lastModified) {
      return cachedStudents;
    }

    console.log('Reading Excel file:', EXCEL_FILE_PATH);
    
    // Read file as buffer first to avoid file access issues
    const buffer = fs.readFileSync(EXCEL_FILE_PATH);
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    
    // Convert to JSON with header row
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { 
      header: 1,
      defval: '',
      raw: false
    });

    if (jsonData.length < 5) {
      console.error('Excel file must have at least 5 rows (headers on row 4)');
      return [];
    }

    // Headers are on row 4 (index 3)
    const headers = jsonData[3] as string[];
    const dataRows = jsonData.slice(4) as string[][];

    console.log('Headers found:', headers);
    console.log('Data rows:', dataRows.length);

    // Map headers to field names
    const headerMap = mapExcelHeaders(headers);
    console.log('Header mapping:', headerMap);

    // Process each row
    const students: ExcelStudent[] = [];
    
    for (let i = 0; i < dataRows.length; i++) {
      const row = dataRows[i];
      
      // Skip empty rows
      if (!row || row.every(cell => !cell || String(cell).trim() === '')) {
        continue;
      }

      const student: ExcelStudent = {};
      
      // Map each cell to the appropriate field
      for (const [fieldName, colIndex] of Object.entries(headerMap)) {
        if (colIndex !== -1 && colIndex < row.length) {
          student[fieldName] = String(row[colIndex] || '').trim();
        }
      }

      // Add row index for reference
      student._rowIndex = i + 5; // +5 because data starts from row 5
      
      students.push(student);
    }

    lastModified = stats.mtimeMs;
    return students;

  } catch (error) {
    console.error('Error reading Excel file:', error);
    console.error('File path:', EXCEL_FILE_PATH);
    console.error('File exists:', fs.existsSync(EXCEL_FILE_PATH));
    
    if (error instanceof Error) {
      console.error('Error details:', {
        name: error.name,
        message: error.message,
        stack: error.stack
      });
    }
    
    // Return sample data as fallback
    console.log('Using fallback sample data');
    return getSampleData();
  }
}

/**
 * Map Excel headers to our field names
 */
function mapExcelHeaders(headers: string[]): { [key: string]: number } {
  const headerMap: { [key: string]: number } = {};
  
  // Define possible header variations (case-insensitive)
  const fieldMappings = {
    sno: ['s.no.', 's.no', 'sno', 'serial no', 'serial number'],
    rollNo: ['roll no', 'roll_no', 'rollno', 'roll number'],
    name: ['name of the student', 'name', 'student name', 'full name'],
    branch: ['branch', 'department', 'stream', 'course'],
    apaarId: ['apaar id', 'apaar_id', 'apaarid'],
    motherName: ['mother name', 'mother_name', 'mothername'],
    motherMobile: ['mother mob no', 'mother mobile', 'mother_mobile', 'mother phone'],
    gender: ['gender', 'sex'],
    aadhaarNo: ['aadhar no.', 'aadhaar no', 'aadhaar_no', 'aadhaar', 'aadhar no', 'aadhar'],
    dob: ['d.o.b', 'dob', 'date of birth', 'birth date'],
    bloodGroup: ['blood group', 'blood_group', 'bloodgroup'],
    studentMobile: ['student mob no', 'student mobile', 'student_mobile', 'mobile', 'phone'],
    fatherName: ['father name', 'father_name', 'fathername'],
    fatherMobile: ['father mobile no', 'father mobile', 'father_mobile', 'father phone'],
    address: ['address', 'residential address', 'home address'],
    mailId: ['mail id', 'email', 'mail_id', 'email id', 'email address']
  };

  // Initialize all fields to -1 (not found)
  for (const fieldName of Object.keys(fieldMappings)) {
    headerMap[fieldName] = -1;
  }
  
  for (let i = 0; i < headers.length; i++) {
    const header = String(headers[i] || '').toLowerCase().trim();
    
    // Find matching field for this header
    for (const [fieldName, possibleHeaders] of Object.entries(fieldMappings)) {
      if (possibleHeaders.includes(header)) {
        headerMap[fieldName] = i;
        break;
      }
    }
  }

  return headerMap;
}

/**
 * Normalize gender values to standard format
 */
function normalizeGender(gender: string): 'Male' | 'Female' | 'Other' {
  const normalized = gender.toLowerCase().trim();
  if (normalized === 'male' || normalized === 'm') {
    return 'Male';
  } else if (normalized === 'female' || normalized === 'f') {
    return 'Female';
  } else {
    return 'Other';
  }
}

/**
 * Normalize blood group values to standard format
 */
function normalizeBloodGroup(bloodGroup: string): string {
  if (!bloodGroup) return '';
  
  // Remove spaces and normalize case
  let normalized = bloodGroup.toUpperCase().replace(/\s+/g, '').trim();
  
  // Handle different formats like O+VE, O +VE, O+ VE -> O+
  normalized = normalized.replace(/VE$/, '').replace(/\+$/, '+').replace(/-$/, '-');
  
  // Ensure proper format
  const validBloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
  
  for (const valid of validBloodGroups) {
    if (normalized.startsWith(valid.replace('+', '').replace('-', ''))) {
      if (normalized.includes('+')) return valid.includes('+') ? valid : valid.replace('-', '+');
      if (normalized.includes('-')) return valid.includes('-') ? valid : valid.replace('+', '-');
    }
  }
  
  return normalized || '';
}

/**
 * Convert Excel row to Student object
 */
function convertToStudent(excelStudent: ExcelStudent, index: number): Student {
  // Parse date of birth
  const dobStr = excelStudent.dob || '';
  let dob: string = '';
  if (dobStr) {
    try {
      // Try to parse various date formats
      const parsedDate = parseDate(dobStr);
      if (parsedDate) {
        dob = parsedDate.toISOString().split('T')[0];
      }
    } catch (error) {
      console.warn(`Invalid date format for row ${index + 1}: ${dobStr}`);
    }
  }

  return {
    id: String(index + 1),
    rollNo: (excelStudent.rollNo || '').toUpperCase(),
    name: excelStudent.name || '',
    branch: (excelStudent.branch || '').toUpperCase(),
    apaarId: excelStudent.apaarId || '',
    motherName: excelStudent.motherName || '',
    motherMobile: excelStudent.motherMobile || '',
    fatherName: excelStudent.fatherName || '',
    fatherMobile: excelStudent.fatherMobile || '',
    gender: normalizeGender(excelStudent.gender || 'Male'),
    aadhaarNo: excelStudent.aadhaarNo || '',
    dob: dob,
    bloodGroup: normalizeBloodGroup(excelStudent.bloodGroup || ''),
    studentMobile: excelStudent.studentMobile || undefined,
    address: excelStudent.address || '',
    mailId: (excelStudent.mailId || '').toLowerCase(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

/**
 * Parse date from various formats
 */
function parseDate(dateStr: string): Date | null {
  // Try various date formats
  const formats = [
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/, // DD/MM/YYYY
    /^(\d{1,2})-(\d{1,2})-(\d{4})$/, // DD-MM-YYYY
    /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/, // YYYY/MM/DD
    /^(\d{4})-(\d{1,2})-(\d{1,2})$/, // YYYY-MM-DD
  ];

  for (const format of formats) {
    const match = dateStr.match(format);
    if (match) {
      let day: number, month: number, year: number;
      
      if (format.source.startsWith('^(\\d{4})')) {
        // Year first format
        year = parseInt(match[1]);
        month = parseInt(match[2]);
        day = parseInt(match[3]);
      } else {
        // Day first format
        day = parseInt(match[1]);
        month = parseInt(match[2]);
        year = parseInt(match[3]);
      }

      // Validate date components
      if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900) {
        continue;
      }

      const date = new Date(year, month - 1, day);
      
      // Check if the date is valid
      if (date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day) {
        return date;
      }
    }
  }

  return null;
}

/**
 * Get all students from Excel file
 */
export function getAllStudents(): Student[] {
  try {
    const excelData = readExcelFile();
    const students = excelData.map((excelStudent, index) => convertToStudent(excelStudent, index));
    
    cachedStudents = students;
    console.log(`Loaded ${students.length} students from Excel file`);
    
    return students;
  } catch (error) {
    console.error('Error getting students:', error);
    return [];
  }
}

/**
 * Search and filter students
 */
export function searchStudents(filters: {
  rollNo?: string;
  name?: string;
  branch?: string;
  gender?: string;
  bloodGroup?: string;
  page?: number;
  limit?: number;
}): {
  students: Student[];
  total: number;
  page: number;
  totalPages: number;
} {
  const allStudents = getAllStudents();
  
  // Apply filters
  let filteredStudents = allStudents.filter(student => {
    if (filters.rollNo && !student.rollNo.toLowerCase().includes(filters.rollNo.toLowerCase())) {
      return false;
    }
    if (filters.name && !student.name.toLowerCase().includes(filters.name.toLowerCase())) {
      return false;
    }
    if (filters.branch && !student.branch.toLowerCase().includes(filters.branch.toLowerCase())) {
      return false;
    }
    if (filters.gender && student.gender !== filters.gender) {
      return false;
    }
    if (filters.bloodGroup && student.bloodGroup !== filters.bloodGroup) {
      return false;
    }
    return true;
  });

  // Apply pagination
  const page = filters.page || 1;
  const limit = filters.limit || 20;
  const total = filteredStudents.length;
  const totalPages = Math.ceil(total / limit);
  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + limit;
  
  const paginatedStudents = filteredStudents.slice(startIndex, endIndex);

  return {
    students: paginatedStudents,
    total,
    page,
    totalPages
  };
}

/**
 * Get student by ID
 */
export function getStudentById(id: string): Student | null {
  const students = getAllStudents();
  return students.find(student => student.id === id) || null;
}

/**
 * Get student by roll number
 */
export function getStudentByRollNo(rollNo: string): Student | null {
  const students = getAllStudents();
  return students.find(student => student.rollNo.toLowerCase() === rollNo.toLowerCase()) || null;
}

/**
 * Get statistics
 */
export function getStudentStats(): {
  total: number;
  byBranch: { [key: string]: number };
  byGender: { [key: string]: number };
  byBloodGroup: { [key: string]: number };
} {
  const students = getAllStudents();
  
  const stats = {
    total: students.length,
    byBranch: {} as { [key: string]: number },
    byGender: {} as { [key: string]: number },
    byBloodGroup: {} as { [key: string]: number }
  };

  students.forEach(student => {
    // Branch stats
    stats.byBranch[student.branch] = (stats.byBranch[student.branch] || 0) + 1;
    
    // Gender stats
    stats.byGender[student.gender] = (stats.byGender[student.gender] || 0) + 1;
    
    // Blood group stats
    stats.byBloodGroup[student.bloodGroup] = (stats.byBloodGroup[student.bloodGroup] || 0) + 1;
  });

  return stats;
}