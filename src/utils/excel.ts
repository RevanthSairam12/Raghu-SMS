import * as XLSX from 'xlsx';
import { Student, ExcelUploadResult, ValidationError } from '@/types';
import { BLOOD_GROUPS, GENDERS } from '@/types';

// Expected Excel column headers (case-insensitive)
// Based on: S.NO.	ROLL NO	NAME OF THE STUDENT	BRANCH	APAAR ID	MOTHER NAME	MOTHER MOB NO	GENDER	AADHAR NO.	D.O.B	BLOOD GROUP	STUDENT MOB NO	FATHER NAME	FATHER MOBILE NO	ADDRESS	MAIL ID
const EXCEL_HEADERS = {
  sno: ['s.no.', 's.no', 'sno', 'serial no', 'serial number'],
  rollNo: ['roll no', 'roll_no', 'rollno', 'roll number', 'student id'],
  name: ['name of the student', 'name', 'student name', 'full name'],
  branch: ['branch', 'department', 'stream', 'course'],
  apaarId: ['apaar id', 'apaar_id', 'apaarid', 'student apaar id'],
  motherName: ['mother name', 'mother_name', 'mothername'],
  motherMobile: ['mother mob no', 'mother mobile', 'mother_mobile', 'mother phone', 'mother contact'],
  gender: ['gender', 'sex'],
  aadhaarNo: ['aadhar no.', 'aadhaar no', 'aadhaar_no', 'aadhaar', 'aadhar no', 'aadhar'],
  dob: ['d.o.b', 'dob', 'date of birth', 'birth date', 'date_of_birth'],
  bloodGroup: ['blood group', 'blood_group', 'bloodgroup', 'blood type'],
  studentMobile: ['student mob no', 'student mobile', 'student_mobile', 'mobile', 'phone', 'contact'],
  fatherName: ['father name', 'father_name', 'fathername'],
  fatherMobile: ['father mobile no', 'father mobile', 'father_mobile', 'father phone', 'father contact'],
  address: ['address', 'residential address', 'home address'],
  mailId: ['mail id', 'email', 'mail_id', 'email id', 'email address']
};

/**
 * Read and parse Excel file
 */
export function readExcelFile(buffer: ArrayBuffer): any[] {
  try {
    const workbook = XLSX.read(buffer, { type: 'array' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    
    // Convert to JSON with header row
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { 
      header: 1,
      defval: '',
      raw: false // Convert all values to strings
    });

    if (jsonData.length < 2) {
      throw new Error('Excel file must contain at least a header row and one data row');
    }

    return jsonData;
  } catch (error) {
    throw new Error(`Failed to read Excel file: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Map Excel headers to our field names
 */
export function mapExcelHeaders(headers: string[]): { [key: string]: number } {
  const headerMap: { [key: string]: number } = {};
  
  for (let i = 0; i < headers.length; i++) {
    const header = headers[i].toLowerCase().trim();
    
    // Find matching field for this header
    for (const [fieldName, possibleHeaders] of Object.entries(EXCEL_HEADERS)) {
      if (possibleHeaders.includes(header)) {
        headerMap[fieldName] = i;
        break;
      }
    }
  }

  return headerMap;
}

/**
 * Validate required fields are present in headers
 */
export function validateRequiredHeaders(headerMap: { [key: string]: number }): string[] {
  const requiredFields = [
    'rollNo', 'name', 'branch', 'apaarId', 'motherName', 'motherMobile',
    'fatherName', 'fatherMobile', 'gender', 'aadhaarNo', 'dob', 'bloodGroup',
    'address', 'mailId'
  ];

  const missingFields = requiredFields.filter(field => !(field in headerMap));
  return missingFields;
}

/**
 * Parse and validate a single row of student data
 */
export function parseStudentRow(
  row: string[], 
  headerMap: { [key: string]: number },
  rowIndex: number
): { student: Partial<Student>; errors: ValidationError[] } {
  const errors: ValidationError[] = [];
  const student: Partial<Student> = {};

  // Helper function to get cell value
  const getCellValue = (field: string): string => {
    const colIndex = headerMap[field];
    return colIndex !== undefined ? String(row[colIndex] || '').trim() : '';
  };

  // Roll Number
  const rollNo = getCellValue('rollNo').toUpperCase();
  if (!rollNo) {
    errors.push({ field: 'rollNo', message: 'Roll number is required', value: rollNo });
  } else {
    student.rollNo = rollNo;
  }

  // Name
  const name = getCellValue('name');
  if (!name) {
    errors.push({ field: 'name', message: 'Name is required', value: name });
  } else if (name.length > 100) {
    errors.push({ field: 'name', message: 'Name must be less than 100 characters', value: name });
  } else {
    student.name = name;
  }

  // Branch
  const branch = getCellValue('branch').toUpperCase();
  if (!branch) {
    errors.push({ field: 'branch', message: 'Branch is required', value: branch });
  } else {
    student.branch = branch;
  }

  // APAAR ID
  const apaarId = getCellValue('apaarId');
  if (!apaarId) {
    errors.push({ field: 'apaarId', message: 'APAAR ID is required', value: apaarId });
  } else {
    student.apaarId = apaarId;
  }

  // Mother details
  const motherName = getCellValue('motherName');
  if (!motherName) {
    errors.push({ field: 'motherName', message: 'Mother name is required', value: motherName });
  } else {
    student.motherName = motherName;
  }

  const motherMobile = getCellValue('motherMobile');
  if (!motherMobile) {
    errors.push({ field: 'motherMobile', message: 'Mother mobile is required', value: motherMobile });
  } else if (!/^[6-9]\d{9}$/.test(motherMobile)) {
    errors.push({ field: 'motherMobile', message: 'Invalid mobile number format', value: motherMobile });
  } else {
    student.motherMobile = motherMobile;
  }

  // Father details
  const fatherName = getCellValue('fatherName');
  if (!fatherName) {
    errors.push({ field: 'fatherName', message: 'Father name is required', value: fatherName });
  } else {
    student.fatherName = fatherName;
  }

  const fatherMobile = getCellValue('fatherMobile');
  if (!fatherMobile) {
    errors.push({ field: 'fatherMobile', message: 'Father mobile is required', value: fatherMobile });
  } else if (!/^[6-9]\d{9}$/.test(fatherMobile)) {
    errors.push({ field: 'fatherMobile', message: 'Invalid mobile number format', value: fatherMobile });
  } else {
    student.fatherMobile = fatherMobile;
  }

  // Gender
  const gender = getCellValue('gender');
  if (!gender) {
    errors.push({ field: 'gender', message: 'Gender is required', value: gender });
  } else if (!GENDERS.includes(gender as any)) {
    errors.push({ field: 'gender', message: `Gender must be one of: ${GENDERS.join(', ')}`, value: gender });
  } else {
    student.gender = gender as 'Male' | 'Female' | 'Other';
  }

  // Aadhaar Number
  const aadhaarNo = getCellValue('aadhaarNo');
  if (!aadhaarNo) {
    errors.push({ field: 'aadhaarNo', message: 'Aadhaar number is required', value: aadhaarNo });
  } else if (!/^\d{12}$/.test(aadhaarNo)) {
    errors.push({ field: 'aadhaarNo', message: 'Aadhaar number must be 12 digits', value: aadhaarNo });
  } else {
    student.aadhaarNo = aadhaarNo;
  }

  // Date of Birth
  const dobStr = getCellValue('dob');
  if (!dobStr) {
    errors.push({ field: 'dob', message: 'Date of birth is required', value: dobStr });
  } else {
    const dob = parseDate(dobStr);
    if (!dob) {
      errors.push({ field: 'dob', message: 'Invalid date format (expected DD/MM/YYYY or similar)', value: dobStr });
    } else if (dob >= new Date()) {
      errors.push({ field: 'dob', message: 'Date of birth must be in the past', value: dobStr });
    } else {
      student.dob = dob;
    }
  }

  // Blood Group
  const bloodGroup = getCellValue('bloodGroup').toUpperCase();
  if (!bloodGroup) {
    errors.push({ field: 'bloodGroup', message: 'Blood group is required', value: bloodGroup });
  } else if (!BLOOD_GROUPS.includes(bloodGroup as any)) {
    errors.push({ field: 'bloodGroup', message: `Blood group must be one of: ${BLOOD_GROUPS.join(', ')}`, value: bloodGroup });
  } else {
    student.bloodGroup = bloodGroup;
  }

  // Student Mobile (optional)
  const studentMobile = getCellValue('studentMobile');
  if (studentMobile && !/^[6-9]\d{9}$/.test(studentMobile)) {
    errors.push({ field: 'studentMobile', message: 'Invalid mobile number format', value: studentMobile });
  } else if (studentMobile) {
    student.studentMobile = studentMobile;
  }

  // Address
  const address = getCellValue('address');
  if (!address) {
    errors.push({ field: 'address', message: 'Address is required', value: address });
  } else {
    student.address = address;
  }

  // Email
  const mailId = getCellValue('mailId').toLowerCase();
  if (!mailId) {
    errors.push({ field: 'mailId', message: 'Email is required', value: mailId });
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mailId)) {
    errors.push({ field: 'mailId', message: 'Invalid email format', value: mailId });
  } else {
    student.mailId = mailId;
  }

  return { student, errors };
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
      if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900 || year > new Date().getFullYear()) {
        continue;
      }

      const date = new Date(year, month - 1, day);
      
      // Check if the date is valid (handles invalid dates like Feb 30)
      if (date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day) {
        return date;
      }
    }
  }

  return null;
}

/**
 * Process entire Excel file
 */
export function processExcelData(buffer: ArrayBuffer): ExcelUploadResult {
  try {
    // Read Excel file
    const jsonData = readExcelFile(buffer);
    
    // Check if we have at least 5 rows (including header on row 4)
    if (jsonData.length < 5) {
      throw new Error('Excel file must contain at least 4 rows with headers on row 4 and data starting from row 5');
    }
    
    // Headers are on row 4 (index 3)
    const headers = jsonData[3] as string[];
    // Data starts from row 5 (index 4)
    const dataRows = jsonData.slice(4);

    // Map headers
    const headerMap = mapExcelHeaders(headers);
    
    // Validate required headers
    const missingHeaders = validateRequiredHeaders(headerMap);
    if (missingHeaders.length > 0) {
      return {
        success: false,
        message: `Missing required columns: ${missingHeaders.join(', ')}`,
        totalRecords: 0,
        successfulRecords: 0,
        failedRecords: 0,
        errors: missingHeaders.map(field => ({
          row: 0,
          field,
          value: '',
          error: `Missing required column: ${field}`
        }))
      };
    }

    const students: Partial<Student>[] = [];
    const allErrors: Array<{ row: number; field: string; value: string; error: string }> = [];

    // Process each data row
    for (let i = 0; i < dataRows.length; i++) {
      const row = dataRows[i] as string[];
      const rowNumber = i + 5; // +5 because data starts from row 5 (index 4)
      
      // Skip empty rows
      if (row.every(cell => !cell || String(cell).trim() === '')) {
        continue;
      }

      const { student, errors } = parseStudentRow(row, headerMap, rowNumber);

      if (errors.length === 0) {
        students.push(student);
      } else {
        // Convert validation errors to upload errors
        allErrors.push(...errors.map(error => ({
          row: rowNumber,
          field: error.field,
          value: String(error.value),
          error: error.message
        })));
      }
    }

    return {
      success: students.length > 0,
      message: `Processed ${students.length} students successfully. ${allErrors.length} errors found.`,
      totalRecords: dataRows.length,
      successfulRecords: students.length,
      failedRecords: allErrors.length / Object.keys(EXCEL_HEADERS).length, // Approximate failed rows
      errors: allErrors
    };

  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error occurred',
      totalRecords: 0,
      successfulRecords: 0,
      failedRecords: 0,
      errors: []
    };
  }
}

/**
 * Generate Excel template for student data
 */
export function generateExcelTemplate(): ArrayBuffer {
  const templateData = [
    // Header row
    [
      'Roll No', 'Name', 'Branch', 'APAAR ID', 'Mother Name', 'Mother Mobile',
      'Father Name', 'Father Mobile', 'Gender', 'Aadhaar No', 'DOB',
      'Blood Group', 'Student Mobile', 'Address', 'Email'
    ],
    // Sample data row
    [
      '21CS001', 'John Doe', 'CSE', 'APAAR123456', 'Jane Doe', '9876543210',
      'John Doe Sr', '9876543211', 'Male', '123456789012', '15/01/2003',
      'O+', '9876543212', '123 Main St, City, State', 'john.doe@email.com'
    ]
  ];

  const worksheet = XLSX.utils.aoa_to_sheet(templateData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Students');

  return XLSX.write(workbook, { type: 'array', bookType: 'xlsx' });
}

/**
 * Export students data to Excel
 */
export function exportStudentsToExcel(students: Student[]): ArrayBuffer {
  const data = [
    // Header row
    [
      'Roll No', 'Name', 'Branch', 'APAAR ID', 'Mother Name', 'Mother Mobile',
      'Father Name', 'Father Mobile', 'Gender', 'Aadhaar No', 'DOB',
      'Blood Group', 'Student Mobile', 'Address', 'Email', 'Created At'
    ],
    // Data rows
    ...students.map(student => [
      student.rollNo,
      student.name,
      student.branch,
      student.apaarId,
      student.motherName,
      student.motherMobile,
      student.fatherName,
      student.fatherMobile,
      student.gender,
      student.aadhaarNo,
      student.dob ? new Date(student.dob).toLocaleDateString('en-GB') : '',
      student.bloodGroup,
      student.studentMobile || '',
      student.address,
      student.mailId,
      student.createdAt ? new Date(student.createdAt).toLocaleDateString('en-GB') : ''
    ])
  ];

  const worksheet = XLSX.utils.aoa_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Students');

  return XLSX.write(workbook, { type: 'array', bookType: 'xlsx' });
}