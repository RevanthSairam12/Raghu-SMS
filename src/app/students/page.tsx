'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Search, 
  Filter, 
  Upload, 
  Download, 
  Eye,
  Edit,
  Users,
  FileText,
  Calendar,
  AlertCircle,
  CheckCircle,
  X,
  Plus,
  RefreshCw,
  FileDown,
  Printer
} from 'lucide-react';
import { exportStudentsToPDF, exportStudentsToCSV, exportStudentProfileToPDF } from '@/utils/exports';

interface User {
  id: string;
  username: string;
  email: string;
  role: string;
  fullName: string;
}

interface Student {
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
  dob: string;
  bloodGroup: string;
  studentMobile?: string;
  address: string;
  mailId: string;
  createdAt: string;
  updatedAt: string;
}

interface SearchFilters {
  rollNo: string;
  name: string;
  branch: string;
  gender: string;
  bloodGroup: string;
}

export default function StudentsPage() {
  const [user, setUser] = useState<User | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [filters, setFilters] = useState<SearchFilters>({
    rollNo: '',
    name: '',
    branch: '',
    gender: '',
    bloodGroup: ''
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalStudents, setTotalStudents] = useState(0);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<any>(null);
  const [isExcelMode, setIsExcelMode] = useState(true); // Use Excel data by default
  
  const router = useRouter();

  // Check authentication
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/me');
        if (response.ok) {
          const data = await response.json();
          setUser(data.data.user);
        } else {
          router.replace('/login');
        }
      } catch {
        router.replace('/login');
      }
    };

    checkAuth();
  }, [router]);

  // Debounced search function
  const searchStudents = useCallback(async () => {
    setIsSearching(true);
    try {
      const searchParams = new URLSearchParams();
      if (filters.rollNo) searchParams.set('rollNo', filters.rollNo);
      if (filters.name) searchParams.set('name', filters.name);
      if (filters.branch) searchParams.set('branch', filters.branch);
      if (filters.gender) searchParams.set('gender', filters.gender);
      if (filters.bloodGroup) searchParams.set('bloodGroup', filters.bloodGroup);
      searchParams.set('page', currentPage.toString());
      searchParams.set('limit', '20');

      const apiEndpoint = isExcelMode ? '/api/students/excel' : '/api/students';
      const response = await fetch(`${apiEndpoint}?${searchParams}`);
      if (response.ok) {
        const data = await response.json();
        setStudents(data.data || []);
        setTotalPages(data.pagination?.totalPages || 1);
        setTotalStudents(data.pagination?.total || 0);
      }
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setIsSearching(false);
      setIsLoading(false);
    }
  }, [filters, currentPage, isExcelMode]);

  // Load students on mount and when filters change
  useEffect(() => {
    if (user) {
      searchStudents();
    }
  }, [user, searchStudents]);

  // Handle file upload
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      setUploadProgress({ status: 'uploading', message: 'Uploading file...' });
      
      const response = await fetch('/api/upload/excel', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();
      
      if (result.success) {
        setUploadProgress({ 
          status: 'success', 
          message: `Successfully uploaded ${result.data.successfulRecords} students!`,
          data: result.data
        });
        // Refresh the student list
        searchStudents();
      } else {
        setUploadProgress({ 
          status: 'error', 
          message: result.error || 'Upload failed',
          errors: result.data?.errors || []
        });
      }
    } catch (error) {
      setUploadProgress({ 
        status: 'error', 
        message: 'Network error occurred during upload' 
      });
    }
  };

  // Download template
  const downloadTemplate = async () => {
    try {
      const response = await fetch('/api/upload/excel');
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'student_template.xlsx';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (error) {
      console.error('Template download error:', error);
    }
  };

  // Reset filters
  const resetFilters = () => {
    setFilters({
      rollNo: '',
      name: '',
      branch: '',
      gender: '',
      bloodGroup: ''
    });
    setCurrentPage(1);
  };

  // Export handlers
  const handleExportPDF = () => {
    exportStudentsToPDF(students);
  };

  const handleExportCSV = () => {
    exportStudentsToCSV(students);
  };

  const handleExportStudentProfile = (student: Student) => {
    exportStudentProfileToPDF(student);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center justify-center w-10 h-10 bg-blue-100 rounded-lg">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Student Database</h1>
                <p className="text-sm text-gray-600">Manage and export student information</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-600">Excel Data:</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isExcelMode}
                    onChange={(e) => {
                      setIsExcelMode(e.target.checked);
                      // Reset current page when switching modes
                      setCurrentPage(1);
                    }}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
                {isExcelMode && (
                  <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">EXCEL FILE</span>
                )}
              </div>
              <button
                onClick={() => router.push('/dashboard')}
                className="px-3 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
              >
                ← Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Statistics Bar */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl shadow-sm border border-blue-100 p-6 mb-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-8">
              <div className="text-center">
                <div className="flex items-center justify-center w-12 h-12 bg-blue-500 rounded-full mb-2">
                  <Users size={24} className="text-white" />
                </div>
                <p className="text-3xl font-bold text-blue-600">{totalStudents.toLocaleString()}</p>
                <p className="text-sm font-medium text-blue-700">Total Students</p>
                <p className="text-xs text-blue-600">in your database</p>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center w-12 h-12 bg-green-500 rounded-full mb-2">
                  <FileText size={24} className="text-white" />
                </div>
                <p className="text-2xl font-bold text-green-600">{students.length}</p>
                <p className="text-sm font-medium text-green-700">Showing Now</p>
                <p className="text-xs text-green-600">on this page</p>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center w-12 h-12 bg-purple-500 rounded-full mb-2">
                  <Calendar size={24} className="text-white" />
                </div>
                <p className="text-2xl font-bold text-purple-600">CSC</p>
                <p className="text-sm font-medium text-purple-700">Branch</p>
                <p className="text-xs text-purple-600">current filter</p>
              </div>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => setShowUploadModal(true)}
                className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-slate-700 hover:bg-slate-800"
              >
                <Upload size={16} className="mr-2" />
                Upload Excel
              </button>
              <button
                onClick={downloadTemplate}
                className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
              >
                <Download size={16} className="mr-2" />
                Template
              </button>
              <button
                onClick={handleExportPDF}
                disabled={students.length === 0}
                className="inline-flex items-center px-4 py-2.5 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white font-medium rounded-lg shadow-md hover:shadow-lg transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                title="Export all students as PDF"
              >
                <FileDown size={18} className="mr-2" />
                Export PDF
              </button>
              <button
                onClick={handleExportCSV}
                disabled={students.length === 0}
                className="inline-flex items-center px-4 py-2.5 bg-gradient-to-r from-slate-600 to-slate-700 hover:from-slate-700 hover:to-slate-800 text-white font-medium rounded-lg shadow-md hover:shadow-lg transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                title="Export all students as CSV spreadsheet"
              >
                <Printer size={18} className="mr-2" />
                Export CSV
              </button>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center mb-4">
            <Search size={20} className="text-blue-600 mr-2" />
            <h3 className="text-lg font-semibold text-gray-900">Find Students</h3>
            <span className="ml-2 text-sm text-gray-500">- Type to search across all fields</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Roll Number</label>
              <div className="relative">
                <input
                  type="text"
                  value={filters.rollNo}
                  onChange={(e) => setFilters({ ...filters, rollNo: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                  placeholder="e.g., 21CSC001"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Student Name</label>
              <div className="relative">
                <input
                  type="text"
                  value={filters.name}
                  onChange={(e) => setFilters({ ...filters, name: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                  placeholder="Enter student name"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Branch</label>
              <div className="relative">
                <input
                  type="text"
                  value={filters.branch}
                  onChange={(e) => setFilters({ ...filters, branch: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                  placeholder="e.g., CSE, ECE"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Gender</label>
              <select
                value={filters.gender}
                onChange={(e) => setFilters({ ...filters, gender: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white"
              >
                <option value="">All Genders</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Blood Group</label>
              <select
                value={filters.bloodGroup}
                onChange={(e) => setFilters({ ...filters, bloodGroup: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white"
              >
                <option value="">All Blood Groups</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
            </div>
          </div>
          <div className="flex justify-between items-center mt-6">
            <div className="flex space-x-3">
              <button
                onClick={searchStudents}
                disabled={isSearching}
                className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-slate-600 to-slate-700 hover:from-slate-700 hover:to-slate-800 text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSearching ? (
                  <RefreshCw size={18} className="mr-2 animate-spin" />
                ) : (
                  <Search size={18} className="mr-2" />
                )}
                {isSearching ? 'Searching...' : 'Search Students'}
              </button>
              <button
                onClick={resetFilters}
                className="inline-flex items-center px-6 py-3 border border-gray-300 text-gray-700 font-medium rounded-lg bg-white hover:bg-gray-50 shadow-sm hover:shadow-md transition-all duration-200"
              >
                <X size={18} className="mr-2" />
                Clear Filters
              </button>
            </div>
            <div className="text-right">
              <p className="text-lg font-semibold text-gray-900">{totalStudents.toLocaleString()}</p>
              <p className="text-sm text-gray-600">
                {isSearching ? 'Searching...' : totalStudents === 1 ? 'student found' : 'students found'}
              </p>
            </div>
          </div>
        </div>

        {/* Students Grid/Table */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          {students.length === 0 ? (
            <div className="px-6 py-20 text-center">
              <div className="flex flex-col items-center">
                <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                  <Users size={40} className="text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No students found</h3>
                <p className="text-gray-500 max-w-sm">Try uploading student data or adjusting your search filters to see results.</p>
              </div>
            </div>
          ) : (
            <div>
              {/* Table Header */}
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-4 border-b border-gray-200">
                <div className="grid grid-cols-12 gap-4 text-xs font-medium text-gray-600 uppercase tracking-wider">
                  <div className="col-span-3">Student Details</div>
                  <div className="col-span-2">Branch & Info</div>
                  <div className="col-span-3">Contact Information</div>
                  <div className="col-span-2">Personal Info</div>
                  <div className="col-span-2">Quick Actions</div>
                </div>
              </div>
              
              {/* Student Cards */}
              <div className="divide-y divide-gray-100">
                {students.map((student, index) => (
                  <div key={student.id} className={`px-6 py-5 hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-all duration-200 border-l-4 hover:border-l-blue-500 ${
                    index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                  }`}>
                    <div className="grid grid-cols-12 gap-4 items-center">
                      {/* Student Details */}
                      <div className="col-span-3">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                            {student.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <h4 className="text-sm font-semibold text-gray-900">{student.name}</h4>
                            <p className="text-xs text-blue-600 font-medium">{student.rollNo}</p>
                            <p className="text-xs text-gray-500">APAAR: {student.apaarId}</p>
                          </div>
                        </div>
                      </div>
                      
                      {/* Branch & Info */}
                      <div className="col-span-2">
                        <div className="space-y-1">
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gradient-to-r from-blue-100 to-blue-200 text-blue-800 shadow-sm">
                            {student.branch}
                          </span>
                          <div className="flex items-center space-x-1">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                              student.gender === 'Male' ? 'bg-blue-100 text-blue-700' : 
                              student.gender === 'Female' ? 'bg-pink-100 text-pink-700' : 
                              'bg-gray-100 text-gray-700'
                            }`}>
                              {student.gender}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      {/* Contact Information */}
                      <div className="col-span-3">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <Calendar size={12} className="text-gray-400" />
                            <span className="text-xs font-medium text-gray-900 truncate">{student.mailId}</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <AlertCircle size={12} className="text-gray-400" />
                            <span className="text-xs text-gray-600">{student.studentMobile || 'No mobile'}</span>
                          </div>
                        </div>
                      </div>
                      
                      {/* Personal Info */}
                      <div className="col-span-2">
                        <div className="space-y-1">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gradient-to-r from-red-100 to-red-200 text-red-800 shadow-sm">
                            {student.bloodGroup || 'N/A'}
                          </span>
                          <div className="text-xs text-gray-500">
                            {student.dob ? new Date(student.dob).toLocaleDateString('en-GB', { 
                              year: 'numeric', 
                              month: 'short' 
                            }) : 'DOB N/A'}
                          </div>
                        </div>
                      </div>
                      
                      {/* Actions */}
                      <div className="col-span-2">
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => setSelectedStudent(student)}
                            className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white rounded-lg text-xs font-medium transition-all duration-200 shadow-sm hover:shadow-md transform hover:scale-105"
                          >
                            <Eye size={14} className="mr-1.5" />
                            View Details
                          </button>
                          <button
                            onClick={() => handleExportStudentProfile(student)}
                            className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-slate-600 to-slate-700 hover:from-slate-700 hover:to-slate-800 text-white rounded-lg text-xs font-medium transition-all duration-200 shadow-sm hover:shadow-md transform hover:scale-105"
                            title="Download PDF Report"
                          >
                            <FileDown size={14} className="mr-1.5" />
                            Download PDF
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
              <div className="flex-1 flex justify-between sm:hidden">
                <button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
              <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-gray-700">
                    Showing page <span className="font-medium">{currentPage}</span> of{' '}
                    <span className="font-medium">{totalPages}</span>
                  </p>
                </div>
                <div>
                  <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                    <button
                      onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                      disabled={currentPage === 1}
                      className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                      disabled={currentPage === totalPages}
                      className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                    >
                      Next
                    </button>
                  </nav>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Upload Student Data</h3>
                <button
                  onClick={() => {
                    setShowUploadModal(false);
                    setUploadProgress(null);
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X size={24} />
                </button>
              </div>

              {!uploadProgress ? (
                <div>
                  <p className="text-sm text-gray-600 mb-4">
                    Upload an Excel file (.xlsx, .xls) or CSV file with student data.
                  </p>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                    <Upload size={48} className="mx-auto text-gray-300 mb-2" />
                    <label className="cursor-pointer">
                      <span className="text-blue-600 hover:text-blue-700 font-medium">
                        Choose file
                      </span>
                      <input
                        type="file"
                        accept=".xlsx,.xls,.csv"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <div className="mt-4">
                    <button
                      onClick={downloadTemplate}
                      className="w-full flex items-center justify-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                    >
                      <Download size={16} className="mr-2" />
                      Download Template
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  {uploadProgress.status === 'uploading' && (
                    <div className="text-center">
                      <RefreshCw size={48} className="mx-auto text-blue-600 mb-2 animate-spin" />
                      <p>{uploadProgress.message}</p>
                    </div>
                  )}
                  
                  {uploadProgress.status === 'success' && (
                    <div className="text-center">
                      <CheckCircle size={48} className="mx-auto text-green-600 mb-2" />
                      <p className="text-green-800 font-medium">{uploadProgress.message}</p>
                      {uploadProgress.data && (
                        <div className="mt-2 text-sm text-gray-600">
                          <p>Total records: {uploadProgress.data.totalRecords}</p>
                          <p>Successful: {uploadProgress.data.successfulRecords}</p>
                          <p>Failed: {uploadProgress.data.failedRecords}</p>
                        </div>
                      )}
                    </div>
                  )}
                  
                  {uploadProgress.status === 'error' && (
                    <div className="text-center">
                      <AlertCircle size={48} className="mx-auto text-red-600 mb-2" />
                      <p className="text-red-800 font-medium">{uploadProgress.message}</p>
                      {uploadProgress.errors && uploadProgress.errors.length > 0 && (
                        <div className="mt-2 max-h-32 overflow-y-auto">
                          {uploadProgress.errors.slice(0, 5).map((error: any, index: number) => (
                            <p key={index} className="text-xs text-red-600">
                              Row {error.row}: {error.error}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Student Detail Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
            {/* Header */}
            <div className="relative bg-gradient-to-r from-blue-600 to-blue-800 px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
                    <Users size={24} className="text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">{selectedStudent.name}</h2>
                    <p className="text-blue-100 text-sm">{selectedStudent.rollNo} • {selectedStudent.branch}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleExportStudentProfile(selectedStudent)}
                    className="inline-flex items-center px-6 py-2.5 bg-white hover:bg-gray-100 text-slate-800 font-semibold rounded-lg shadow-md hover:shadow-lg transition-all duration-200 transform hover:scale-105"
                    title="Download detailed student profile as PDF"
                  >
                    <FileDown size={18} className="mr-2" />
                    Download PDF
                  </button>
                  <button
                    onClick={() => setSelectedStudent(null)}
                    className="p-2 hover:bg-white hover:bg-opacity-20 text-white rounded-lg transition-all duration-200"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="max-h-[calc(90vh-100px)] overflow-y-auto">
              <div className="p-6">
                {/* Personal Information Section */}
                <div className="mb-8">
                  <div className="flex items-center mb-4">
                    <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center mr-3">
                      <Users size={18} className="text-blue-600" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">Personal Information</h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div className="bg-gray-50 rounded-lg p-4">
                      <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Full Name</label>
                      <p className="text-sm font-medium text-gray-900 mt-1">{selectedStudent.name}</p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Roll Number</label>
                      <p className="text-sm font-medium text-blue-600 mt-1">{selectedStudent.rollNo}</p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">APAAR ID</label>
                      <p className="text-sm font-medium text-gray-900 mt-1">{selectedStudent.apaarId}</p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Gender</label>
                      <div className="flex items-center mt-1">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          selectedStudent.gender === 'Male' ? 'bg-blue-100 text-blue-800' : 
                          selectedStudent.gender === 'Female' ? 'bg-pink-100 text-pink-800' : 
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {selectedStudent.gender}
                        </span>
                      </div>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Blood Group</label>
                      <div className="flex items-center mt-1">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                          {selectedStudent.bloodGroup || 'Not specified'}
                        </span>
                      </div>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Date of Birth</label>
                      <p className="text-sm font-medium text-gray-900 mt-1">
                        {selectedStudent.dob ? new Date(selectedStudent.dob).toLocaleDateString('en-GB') : 'Not provided'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Contact Information Section */}
                <div className="mb-8">
                  <div className="flex items-center mb-4">
                    <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center mr-3">
                      <Calendar size={18} className="text-green-600" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">Contact Information</h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200">
                      <div className="flex items-center mb-2">
                        <Users size={16} className="text-blue-600 mr-2" />
                        <label className="text-xs font-medium text-blue-700 uppercase tracking-wide">Student Contact</label>
                      </div>
                      <div className="space-y-2">
                        <div>
                          <span className="text-xs text-blue-600">Email:</span>
                          <p className="text-sm font-medium text-blue-900">{selectedStudent.mailId}</p>
                        </div>
                        <div>
                          <span className="text-xs text-blue-600">Mobile:</span>
                          <p className="text-sm font-medium text-blue-900">{selectedStudent.studentMobile || 'Not provided'}</p>
                        </div>
                        <div>
                          <span className="text-xs text-blue-600">Aadhaar:</span>
                          <p className="text-sm font-medium text-blue-900">{selectedStudent.aadhaarNo || 'Not provided'}</p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="bg-gradient-to-r from-purple-50 to-purple-100 rounded-lg p-4 border border-purple-200">
                        <div className="flex items-center mb-2">
                          <Users size={16} className="text-purple-600 mr-2" />
                          <label className="text-xs font-medium text-purple-700 uppercase tracking-wide">Mother's Details</label>
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm font-medium text-purple-900">{selectedStudent.motherName}</p>
                          <p className="text-xs text-purple-700">{selectedStudent.motherMobile}</p>
                        </div>
                      </div>
                      
                      <div className="bg-gradient-to-r from-indigo-50 to-indigo-100 rounded-lg p-4 border border-indigo-200">
                        <div className="flex items-center mb-2">
                          <Users size={16} className="text-indigo-600 mr-2" />
                          <label className="text-xs font-medium text-indigo-700 uppercase tracking-wide">Father's Details</label>
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm font-medium text-indigo-900">{selectedStudent.fatherName}</p>
                          <p className="text-xs text-indigo-700">{selectedStudent.fatherMobile}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Address Section */}
                <div className="mb-6">
                  <div className="flex items-center mb-4">
                    <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center mr-3">
                      <AlertCircle size={18} className="text-orange-600" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">Address Information</h3>
                  </div>
                  <div className="bg-orange-50 rounded-lg p-4 border border-orange-200">
                    <p className="text-sm text-orange-900">{selectedStudent.address || 'Address not provided'}</p>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Footer */}
            <div className="border-t border-gray-200 px-6 py-4 bg-gray-50">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <span className="text-xs text-gray-500">Student ID: {selectedStudent.id}</span>
                  <span className="text-xs text-gray-500">•</span>
                  <span className="text-xs text-gray-500">Branch: {selectedStudent.branch}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setSelectedStudent(null)}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                  >
                    Close
                  </button>
                  <button
                    onClick={() => handleExportStudentProfile(selectedStudent)}
                    className="inline-flex items-center px-6 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-slate-600 to-slate-700 hover:from-slate-700 hover:to-slate-800 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 transform hover:scale-105"
                    title="Download student profile as PDF"
                  >
                    <FileDown size={16} className="mr-2" />
                    Download Profile PDF
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}