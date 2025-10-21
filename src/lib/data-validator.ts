import { Student } from '@/types';

export interface ValidationIssue {
  field: string;
  value: any;
  issue: string;
  severity: 'error' | 'warning' | 'info';
  suggestion?: string;
}

export interface StudentValidationResult {
  student: Student;
  isValid: boolean;
  issues: ValidationIssue[];
  cleanedStudent?: Student;
}

export interface DataQualityReport {
  totalStudents: number;
  validStudents: number;
  invalidStudents: number;
  qualityScore: number;
  issuesSummary: {
    [key: string]: {
      count: number;
      severity: 'error' | 'warning' | 'info';
      examples: string[];
    };
  };
  fieldStats: {
    [key: string]: {
      completeness: number;
      validEntries: number;
      invalidEntries: number;
      missingEntries: number;
    };
  };
}

/**
 * Validate and clean a single student record
 */
export function validateStudent(student: Student): StudentValidationResult {
  const issues: ValidationIssue[] = [];
  const cleanedStudent: Student = { ...student };

  // Validate Roll Number
  validateRollNo(student.rollNo, issues);
  cleanedStudent.rollNo = cleanRollNo(student.rollNo);

  // Validate Name
  validateName(student.name, issues);
  cleanedStudent.name = cleanName(student.name);

  // Validate Branch
  validateBranch(student.branch, issues);
  cleanedStudent.branch = cleanBranch(student.branch);

  // Validate Gender
  validateGender(student.gender, issues);
  cleanedStudent.gender = cleanGender(student.gender);

  // Validate Blood Group
  validateBloodGroup(student.bloodGroup, issues);
  cleanedStudent.bloodGroup = cleanBloodGroup(student.bloodGroup);

  // Validate Email
  validateEmail(student.mailId, issues);
  cleanedStudent.mailId = cleanEmail(student.mailId);

  // Validate Mobile Numbers
  validateMobile(student.studentMobile, 'studentMobile', issues);
  validateMobile(student.motherMobile, 'motherMobile', issues);
  validateMobile(student.fatherMobile, 'fatherMobile', issues);
  
  cleanedStudent.studentMobile = cleanMobile(student.studentMobile);
  cleanedStudent.motherMobile = cleanMobile(student.motherMobile);
  cleanedStudent.fatherMobile = cleanMobile(student.fatherMobile);

  // Validate Aadhaar Number
  validateAadhaar(student.aadhaarNo, issues);
  cleanedStudent.aadhaarNo = cleanAadhaar(student.aadhaarNo);

  // Validate Date of Birth
  validateDOB(student.dob, issues);
  cleanedStudent.dob = cleanDOB(student.dob);

  // Validate Address
  validateAddress(student.address, issues);
  cleanedStudent.address = cleanAddress(student.address);

  // Validate Parent Names
  validateParentName(student.motherName, 'motherName', issues);
  validateParentName(student.fatherName, 'fatherName', issues);
  
  cleanedStudent.motherName = cleanParentName(student.motherName);
  cleanedStudent.fatherName = cleanParentName(student.fatherName);

  // Validate APAAR ID
  validateApaarId(student.apaarId, issues);
  cleanedStudent.apaarId = cleanApaarId(student.apaarId);

  const isValid = !issues.some(issue => issue.severity === 'error');

  return {
    student,
    isValid,
    issues,
    cleanedStudent
  };
}

/**
 * Validate multiple students and generate quality report
 */
export function validateStudentData(students: Student[]): {
  results: StudentValidationResult[];
  report: DataQualityReport;
} {
  const results = students.map(student => validateStudent(student));
  const report = generateDataQualityReport(results);

  return { results, report };
}

/**
 * Roll Number Validation
 */
function validateRollNo(rollNo: string, issues: ValidationIssue[]) {
  if (!rollNo || rollNo.trim() === '') {
    issues.push({
      field: 'rollNo',
      value: rollNo,
      issue: 'Roll number is required',
      severity: 'error',
      suggestion: 'Please provide a valid roll number'
    });
    return;
  }

  // Check format (should be like 21CSC001, 22ETC042, etc.)
  const rollNoPattern = /^[0-9]{2}[A-Z]{2,4}[0-9]{3}$/;
  if (!rollNoPattern.test(rollNo.toUpperCase())) {
    issues.push({
      field: 'rollNo',
      value: rollNo,
      issue: 'Invalid roll number format',
      severity: 'warning',
      suggestion: 'Format should be like 21CSC001 (YYBranchNNN)'
    });
  }
}

function cleanRollNo(rollNo: string): string {
  if (!rollNo) return '';
  return rollNo.toUpperCase().trim().replace(/\s+/g, '');
}

/**
 * Name Validation
 */
function validateName(name: string, issues: ValidationIssue[]) {
  if (!name || name.trim() === '') {
    issues.push({
      field: 'name',
      value: name,
      issue: 'Student name is required',
      severity: 'error'
    });
    return;
  }

  if (name.length < 2) {
    issues.push({
      field: 'name',
      value: name,
      issue: 'Name too short',
      severity: 'warning',
      suggestion: 'Name should be at least 2 characters'
    });
  }

  if (!/^[a-zA-Z\s.]+$/.test(name)) {
    issues.push({
      field: 'name',
      value: name,
      issue: 'Name contains invalid characters',
      severity: 'warning',
      suggestion: 'Name should only contain letters, spaces, and dots'
    });
  }
}

function cleanName(name: string): string {
  if (!name) return '';
  return name.trim()
    .replace(/\s+/g, ' ') // Replace multiple spaces with single space
    .replace(/\b\w/g, c => c.toUpperCase()); // Title case
}

/**
 * Branch Validation
 */
function validateBranch(branch: string, issues: ValidationIssue[]) {
  if (!branch || branch.trim() === '') {
    issues.push({
      field: 'branch',
      value: branch,
      issue: 'Branch is required',
      severity: 'error'
    });
    return;
  }

  const validBranches = ['CSE', 'CSC', 'ETC', 'EEE', 'MECH', 'CIVIL', 'IT', 'ECE'];
  if (!validBranches.includes(branch.toUpperCase())) {
    issues.push({
      field: 'branch',
      value: branch,
      issue: 'Unknown branch code',
      severity: 'info',
      suggestion: `Expected one of: ${validBranches.join(', ')}`
    });
  }
}

function cleanBranch(branch: string): string {
  if (!branch) return '';
  
  // Normalize common variations
  const branchMap: { [key: string]: string } = {
    'COMPUTER SCIENCE': 'CSE',
    'COMPUTER SCIENCE AND ENGINEERING': 'CSE',
    'CS': 'CSE',
    'CSC': 'CSC',
    'ELECTRONICS': 'ECE',
    'ELECTRONICS AND COMMUNICATION': 'ECE',
    'ETC': 'ETC',
    'ELECTRICAL': 'EEE',
    'MECHANICAL': 'MECH',
    'CIVIL ENGINEERING': 'CIVIL',
    'INFORMATION TECHNOLOGY': 'IT'
  };

  const normalized = branch.toUpperCase().trim();
  return branchMap[normalized] || normalized;
}

/**
 * Gender Validation
 */
function validateGender(gender: string, issues: ValidationIssue[]) {
  if (!gender || gender.trim() === '') {
    issues.push({
      field: 'gender',
      value: gender,
      issue: 'Gender is required',
      severity: 'error'
    });
    return;
  }

  const validGenders = ['Male', 'Female', 'Other'];
  if (!validGenders.includes(gender)) {
    issues.push({
      field: 'gender',
      value: gender,
      issue: 'Invalid gender value',
      severity: 'warning',
      suggestion: 'Expected: Male, Female, or Other'
    });
  }
}

function cleanGender(gender: string): 'Male' | 'Female' | 'Other' {
  if (!gender) return 'Other';
  
  const normalized = gender.toLowerCase().trim();
  if (['male', 'm', 'man', 'boy'].includes(normalized)) {
    return 'Male';
  } else if (['female', 'f', 'woman', 'girl'].includes(normalized)) {
    return 'Female';
  } else {
    return 'Other';
  }
}

/**
 * Blood Group Validation
 */
function validateBloodGroup(bloodGroup: string, issues: ValidationIssue[]) {
  if (!bloodGroup || bloodGroup.trim() === '') {
    issues.push({
      field: 'bloodGroup',
      value: bloodGroup,
      issue: 'Blood group is missing',
      severity: 'warning',
      suggestion: 'Blood group information is helpful for medical purposes'
    });
    return;
  }

  const validBloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
  if (!validBloodGroups.includes(bloodGroup)) {
    issues.push({
      field: 'bloodGroup',
      value: bloodGroup,
      issue: 'Invalid blood group format',
      severity: 'warning',
      suggestion: 'Expected format: A+, A-, B+, B-, AB+, AB-, O+, O-'
    });
  }
}

function cleanBloodGroup(bloodGroup: string): string {
  if (!bloodGroup) return '';
  
  // Remove spaces and normalize
  let cleaned = bloodGroup.toUpperCase().replace(/\s+/g, '').trim();
  
  // Handle variations like O+VE -> O+
  cleaned = cleaned.replace(/VE$/, '');
  
  // Fix common issues
  cleaned = cleaned.replace(/\+$/, '+').replace(/-$/, '-');
  
  // Map common variations
  const bloodGroupMap: { [key: string]: string } = {
    'OPOSITIVE': 'O+',
    'ONEGATIVE': 'O-',
    'APOSITIVE': 'A+',
    'ANEGATIVE': 'A-',
    'BPOSITIVE': 'B+',
    'BNEGATIVE': 'B-',
    'ABPOSITIVE': 'AB+',
    'ABNEGATIVE': 'AB-'
  };

  return bloodGroupMap[cleaned] || cleaned;
}

/**
 * Email Validation
 */
function validateEmail(email: string, issues: ValidationIssue[]) {
  if (!email || email.trim() === '') {
    issues.push({
      field: 'mailId',
      value: email,
      issue: 'Email address is missing',
      severity: 'warning',
      suggestion: 'Email is important for communication'
    });
    return;
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(email)) {
    issues.push({
      field: 'mailId',
      value: email,
      issue: 'Invalid email format',
      severity: 'error',
      suggestion: 'Email should be in format: user@domain.com'
    });
  }
}

function cleanEmail(email: string): string {
  if (!email) return '';
  return email.toLowerCase().trim();
}

/**
 * Mobile Number Validation
 */
function validateMobile(mobile: string | undefined, field: string, issues: ValidationIssue[]) {
  if (!mobile || mobile.trim() === '') {
    const severity = field === 'studentMobile' ? 'warning' : 'info';
    issues.push({
      field,
      value: mobile,
      issue: `${field} is missing`,
      severity,
      suggestion: 'Mobile number is helpful for communication'
    });
    return;
  }

  // Remove all non-digit characters
  const digits = mobile.replace(/\D/g, '');
  
  if (digits.length !== 10) {
    issues.push({
      field,
      value: mobile,
      issue: 'Invalid mobile number length',
      severity: 'warning',
      suggestion: 'Mobile number should be 10 digits'
    });
  }

  if (!digits.match(/^[6-9]/)) {
    issues.push({
      field,
      value: mobile,
      issue: 'Invalid mobile number format',
      severity: 'warning',
      suggestion: 'Mobile number should start with 6, 7, 8, or 9'
    });
  }
}

function cleanMobile(mobile: string | undefined): string {
  if (!mobile) return '';
  
  // Remove all non-digit characters
  const digits = mobile.replace(/\D/g, '');
  
  // Return 10-digit number if valid
  if (digits.length === 10 && digits.match(/^[6-9]/)) {
    return digits;
  }
  
  return mobile; // Return original if can't clean
}

/**
 * Aadhaar Number Validation
 */
function validateAadhaar(aadhaar: string, issues: ValidationIssue[]) {
  if (!aadhaar || aadhaar.trim() === '') {
    issues.push({
      field: 'aadhaarNo',
      value: aadhaar,
      issue: 'Aadhaar number is missing',
      severity: 'warning',
      suggestion: 'Aadhaar number is required for government records'
    });
    return;
  }

  const digits = aadhaar.replace(/\D/g, '');
  if (digits.length !== 12) {
    issues.push({
      field: 'aadhaarNo',
      value: aadhaar,
      issue: 'Invalid Aadhaar number length',
      severity: 'error',
      suggestion: 'Aadhaar number should be 12 digits'
    });
  }
}

function cleanAadhaar(aadhaar: string): string {
  if (!aadhaar) return '';
  
  // Remove all non-digit characters
  const digits = aadhaar.replace(/\D/g, '');
  
  // Return 12-digit number if valid
  if (digits.length === 12) {
    return digits;
  }
  
  return aadhaar; // Return original if can't clean
}

/**
 * Date of Birth Validation
 */
function validateDOB(dob: string, issues: ValidationIssue[]) {
  if (!dob || dob.trim() === '') {
    issues.push({
      field: 'dob',
      value: dob,
      issue: 'Date of birth is missing',
      severity: 'warning'
    });
    return;
  }

  const parsedDate = new Date(dob);
  if (isNaN(parsedDate.getTime())) {
    issues.push({
      field: 'dob',
      value: dob,
      issue: 'Invalid date format',
      severity: 'error',
      suggestion: 'Use YYYY-MM-DD format'
    });
    return;
  }

  const currentYear = new Date().getFullYear();
  const birthYear = parsedDate.getFullYear();
  
  if (birthYear < 1990 || birthYear > currentYear - 16) {
    issues.push({
      field: 'dob',
      value: dob,
      issue: 'Unrealistic birth year',
      severity: 'warning',
      suggestion: 'Check if the birth year is correct'
    });
  }
}

function cleanDOB(dob: string): string {
  if (!dob) return '';
  
  const parsedDate = new Date(dob);
  if (!isNaN(parsedDate.getTime())) {
    return parsedDate.toISOString().split('T')[0];
  }
  
  return dob;
}

/**
 * Address Validation
 */
function validateAddress(address: string, issues: ValidationIssue[]) {
  if (!address || address.trim() === '') {
    issues.push({
      field: 'address',
      value: address,
      issue: 'Address is missing',
      severity: 'warning'
    });
    return;
  }

  if (address.length < 10) {
    issues.push({
      field: 'address',
      value: address,
      issue: 'Address seems incomplete',
      severity: 'info',
      suggestion: 'Consider providing a complete address'
    });
  }
}

function cleanAddress(address: string): string {
  if (!address) return '';
  return address.trim().replace(/\s+/g, ' ');
}

/**
 * Parent Name Validation
 */
function validateParentName(name: string, field: string, issues: ValidationIssue[]) {
  if (!name || name.trim() === '') {
    issues.push({
      field,
      value: name,
      issue: `${field} is missing`,
      severity: 'info'
    });
    return;
  }

  if (name.length < 2) {
    issues.push({
      field,
      value: name,
      issue: `${field} too short`,
      severity: 'warning'
    });
  }
}

function cleanParentName(name: string): string {
  if (!name) return '';
  return name.trim()
    .replace(/\s+/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase());
}

/**
 * APAAR ID Validation
 */
function validateApaarId(apaarId: string, issues: ValidationIssue[]) {
  if (!apaarId || apaarId.trim() === '') {
    issues.push({
      field: 'apaarId',
      value: apaarId,
      issue: 'APAAR ID is missing',
      severity: 'info',
      suggestion: 'APAAR ID is useful for educational records'
    });
  }
}

function cleanApaarId(apaarId: string): string {
  if (!apaarId) return '';
  return apaarId.toUpperCase().trim();
}

/**
 * Generate comprehensive data quality report
 */
function generateDataQualityReport(results: StudentValidationResult[]): DataQualityReport {
  const totalStudents = results.length;
  const validStudents = results.filter(r => r.isValid).length;
  const invalidStudents = totalStudents - validStudents;
  
  // Calculate quality score (0-100)
  const totalIssues = results.reduce((sum, r) => sum + r.issues.length, 0);
  const errorCount = results.reduce((sum, r) => sum + r.issues.filter(i => i.severity === 'error').length, 0);
  const warningCount = results.reduce((sum, r) => sum + r.issues.filter(i => i.severity === 'warning').length, 0);
  
  const qualityScore = Math.max(0, Math.min(100, 100 - (errorCount * 5 + warningCount * 2)));

  // Issues summary
  const issuesSummary: { [key: string]: { count: number; severity: 'error' | 'warning' | 'info'; examples: string[] } } = {};
  
  results.forEach(result => {
    result.issues.forEach(issue => {
      const key = `${issue.field}: ${issue.issue}`;
      if (!issuesSummary[key]) {
        issuesSummary[key] = {
          count: 0,
          severity: issue.severity,
          examples: []
        };
      }
      issuesSummary[key].count++;
      if (issuesSummary[key].examples.length < 3) {
        issuesSummary[key].examples.push(String(issue.value));
      }
    });
  });

  // Field statistics
  const fieldStats: { [key: string]: { completeness: number; validEntries: number; invalidEntries: number; missingEntries: number } } = {};
  
  const fields = ['rollNo', 'name', 'branch', 'gender', 'bloodGroup', 'mailId', 'studentMobile', 'aadhaarNo', 'dob', 'address'];
  
  fields.forEach(field => {
    let validEntries = 0;
    let invalidEntries = 0;
    let missingEntries = 0;

    results.forEach(result => {
      const fieldValue = (result.student as any)[field];
      const hasFieldIssues = result.issues.some(issue => issue.field === field);
      
      if (!fieldValue || fieldValue.trim() === '') {
        missingEntries++;
      } else if (hasFieldIssues) {
        invalidEntries++;
      } else {
        validEntries++;
      }
    });

    const completeness = ((validEntries + invalidEntries) / totalStudents) * 100;

    fieldStats[field] = {
      completeness,
      validEntries,
      invalidEntries,
      missingEntries
    };
  });

  return {
    totalStudents,
    validStudents,
    invalidStudents,
    qualityScore,
    issuesSummary,
    fieldStats
  };
}

/**
 * Get clean students with all validation issues resolved
 */
export function getCleanedStudents(students: Student[]): Student[] {
  const { results } = validateStudentData(students);
  return results.map(result => result.cleanedStudent || result.student);
}

/**
 * Export validation results as CSV
 */
export function exportValidationReport(results: StudentValidationResult[]): string {
  const headers = [
    'Roll No',
    'Name',
    'Valid',
    'Issues Count',
    'Error Count',
    'Warning Count',
    'Issues Summary'
  ];

  const rows = results.map(result => [
    result.student.rollNo,
    result.student.name,
    result.isValid ? 'Yes' : 'No',
    result.issues.length.toString(),
    result.issues.filter(i => i.severity === 'error').length.toString(),
    result.issues.filter(i => i.severity === 'warning').length.toString(),
    result.issues.map(i => `${i.field}: ${i.issue}`).join('; ')
  ]);

  return [headers, ...rows].map(row => row.join(',')).join('\n');
}