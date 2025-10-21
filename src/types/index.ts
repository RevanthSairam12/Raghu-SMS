// User and Authentication Types
export interface User {
  id: string;
  username: string;
  email: string;
  role: 'teacher' | 'admin';
  fullName: string;
  department?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  lastLogin?: Date;
}

export interface LoginCredentials {
  username: string;
  password: string;
  rememberMe?: boolean;
}

export interface AuthResponse {
  success: boolean;
  token?: string;
  user?: User;
  message?: string;
}

// Student Data Types
export interface Student {
  id: string;
  rollNo: string;
  name: string;
  branch: string;
  apaarId: string;
  motherName: string;
  motherMobile: string;
  fatherName: string;
  fatherMobile: string;
  gender: 'Male' | 'Female' | 'Other';
  aadhaarNo: string;
  dob: Date;
  bloodGroup: string;
  studentMobile?: string;
  address: string;
  mailId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface StudentSearchFilters {
  rollNo?: string;
  name?: string;
  branch?: string;
  apaarId?: string;
  gender?: string;
  bloodGroup?: string;
  dobFrom?: Date;
  dobTo?: Date;
}

export interface SearchSuggestion {
  type: 'rollNo' | 'name' | 'apaarId';
  value: string;
  label: string;
}

// Attendance Types
export interface AttendanceRecord {
  id: string;
  studentId: string;
  rollNo: string;
  date: Date;
  isPresent: boolean;
  subject?: string;
  period?: string;
  markedBy: string;
  createdAt: Date;
}

export interface AttendanceStats {
  totalDays: number;
  presentDays: number;
  absentDays: number;
  percentage: number;
  lastUpdated: Date;
}

export interface AttendanceSummary {
  studentId: string;
  rollNo: string;
  name: string;
  branch: string;
  stats: AttendanceStats;
  recentRecords: AttendanceRecord[];
}

// Dashboard Analytics Types
export interface BranchStats {
  branch: string;
  totalStudents: number;
  maleCount: number;
  femaleCount: number;
  otherCount: number;
  avgAttendance?: number;
}

export interface BloodGroupStats {
  bloodGroup: string;
  count: number;
  percentage: number;
}

export interface DashboardData {
  totalStudents: number;
  branchStats: BranchStats[];
  bloodGroupStats: BloodGroupStats[];
  genderDistribution: {
    male: number;
    female: number;
    other: number;
  };
  recentlyAccessedStudents: Student[];
  favoriteStudents: Student[];
  attendanceOverview: {
    avgAttendance: number;
    lowAttendanceCount: number;
    threshold: number;
  };
}

// Audit and Logging Types
export interface AuditLog {
  id: string;
  userId: string;
  username: string;
  action: 'VIEW' | 'EDIT' | 'DELETE' | 'EXPORT' | 'LOGIN' | 'LOGOUT' | 'UPLOAD' | 'SEARCH';
  resourceType: 'STUDENT' | 'ATTENDANCE' | 'USER' | 'SYSTEM';
  resourceId?: string;
  details: string;
  ipAddress?: string;
  userAgent?: string;
  timestamp: Date;
}

// File Management Types
export interface ExcelUploadResult {
  success: boolean;
  message: string;
  totalRecords: number;
  successfulRecords: number;
  failedRecords: number;
  errors: Array<{
    row: number;
    field: string;
    value: string;
    error: string;
  }>;
}

export interface ExportOptions {
  format: 'pdf' | 'csv' | 'xlsx';
  includeFields: string[];
  filters?: StudentSearchFilters;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PaginationParams {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

// UI Component Types
export interface TableColumn {
  key: string;
  label: string;
  sortable?: boolean;
  width?: string;
  align?: 'left' | 'center' | 'right';
  render?: (value: any, record: any) => React.ReactNode;
}

export interface ChartData {
  label: string;
  value: number;
  color?: string;
}

// Theme and Settings Types
export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  language: string;
  timezone: string;
  dateFormat: string;
  pageSize: number;
  favoriteStudents: string[];
}

// Google Sheets Integration Types
export interface GoogleSheetsConfig {
  spreadsheetId: string;
  sheetName: string;
  apiKey: string;
  serviceAccountEmail: string;
  privateKey: string;
}

export interface AttendanceSheetRow {
  rollNo: string;
  name: string;
  date: string;
  status: 'Present' | 'Absent' | 'Late';
  subject?: string;
  period?: string;
}

// Database Model Interfaces
export interface DatabaseConfig {
  type: 'mongodb' | 'mysql' | 'postgresql';
  connectionString?: string;
  host?: string;
  port?: number;
  username?: string;
  password?: string;
  database?: string;
}

// Error Types
export interface ValidationError {
  field: string;
  message: string;
  value?: any;
}

export interface AppError extends Error {
  statusCode?: number;
  isOperational?: boolean;
}

// Constants
export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export const GENDERS = ['Male', 'Female', 'Other'] as const;
export const USER_ROLES = ['teacher', 'admin'] as const;
export const ATTENDANCE_THRESHOLD = 75; // Default attendance threshold percentage