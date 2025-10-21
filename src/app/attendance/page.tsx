'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Calendar, 
  Users, 
  CheckCircle, 
  XCircle, 
  Clock,
  FileText,
  Download,
  Search,
  Filter,
  BarChart3,
  AlertCircle
} from 'lucide-react';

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
  gender: string;
  present?: boolean;
}

interface AttendanceRecord {
  date: string;
  subject: string;
  totalStudents: number;
  presentStudents: number;
  absentStudents: number;
  percentage: number;
}

export default function AttendancePage() {
  const [user, setUser] = useState<User | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedSubject, setSelectedSubject] = useState('Computer Science');
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  
  const router = useRouter();

  const subjects = ['Computer Science', 'Mathematics', 'Physics', 'English', 'Chemistry'];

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

  // Load students
  useEffect(() => {
    const loadStudents = async () => {
      if (!user) return;

      try {
        const response = await fetch('/api/students/excel');
        if (response.ok) {
          const data = await response.json();
          const studentsWithAttendance = data.data.map((student: any) => ({
            ...student,
            present: true // Default to present
          }));
          setStudents(studentsWithAttendance);
        }
      } catch (error) {
        console.error('Error loading students:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadStudents();
  }, [user]);

  // Load attendance records (mock data for now)
  useEffect(() => {
    const mockRecords: AttendanceRecord[] = [
      {
        date: '2024-01-06',
        subject: 'Computer Science',
        totalStudents: 19,
        presentStudents: 17,
        absentStudents: 2,
        percentage: 89.5
      },
      {
        date: '2024-01-05',
        subject: 'Mathematics',
        totalStudents: 19,
        presentStudents: 18,
        absentStudents: 1,
        percentage: 94.7
      },
      {
        date: '2024-01-04',
        subject: 'Computer Science',
        totalStudents: 19,
        presentStudents: 16,
        absentStudents: 3,
        percentage: 84.2
      }
    ];
    setAttendanceRecords(mockRecords);
  }, []);

  const handleAttendanceToggle = (studentId: string) => {
    setStudents(prev => 
      prev.map(student => 
        student.id === studentId 
          ? { ...student, present: !student.present }
          : student
      )
    );
  };

  const handleSaveAttendance = () => {
    const presentCount = students.filter(s => s.present).length;
    const totalCount = students.length;
    const percentage = totalCount > 0 ? (presentCount / totalCount) * 100 : 0;

    const newRecord: AttendanceRecord = {
      date: selectedDate,
      subject: selectedSubject,
      totalStudents: totalCount,
      presentStudents: presentCount,
      absentStudents: totalCount - presentCount,
      percentage: parseFloat(percentage.toFixed(1))
    };

    setAttendanceRecords(prev => [newRecord, ...prev]);
    
    alert(`Attendance saved successfully!\nPresent: ${presentCount}/${totalCount} (${percentage.toFixed(1)}%)`);
  };

  const filteredStudents = students.filter(student =>
    student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.rollNo.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
              <div className="flex items-center justify-center w-10 h-10 bg-green-100 rounded-lg">
                <Calendar className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Attendance Management</h1>
                <p className="text-sm text-gray-600">Track and manage student attendance</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={() => router.push('/attendance/reports')}
                className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-purple-600 to-purple-700 text-white text-sm font-semibold rounded-lg hover:from-purple-700 hover:to-purple-800 transition-all duration-200"
              >
                <BarChart3 size={16} className="mr-2" />
                View Reports
              </button>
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
        {/* Control Panel */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Date</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Subject</label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                {subjects.map(subject => (
                  <option key={subject} value={subject}>{subject}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Search Students</label>
              <div className="relative">
                <Search size={18} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by name or roll no"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
            </div>
            <div className="flex items-end">
              <button
                onClick={handleSaveAttendance}
                className="w-full px-6 py-2 bg-gradient-to-r from-green-600 to-green-700 text-white font-semibold rounded-lg hover:from-green-700 hover:to-green-800 transition-all duration-200"
              >
                Save Attendance
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Attendance List */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200">
              <div className="p-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900">Student Attendance</h3>
                  <div className="flex items-center space-x-4 text-sm">
                    <span className="flex items-center text-green-600">
                      <CheckCircle size={16} className="mr-1" />
                      Present: {filteredStudents.filter(s => s.present).length}
                    </span>
                    <span className="flex items-center text-red-600">
                      <XCircle size={16} className="mr-1" />
                      Absent: {filteredStudents.filter(s => !s.present).length}
                    </span>
                  </div>
                </div>
              </div>
              <div className="divide-y divide-gray-100 max-h-96 overflow-y-auto">
                {filteredStudents.map((student) => (
                  <div key={student.id} className="p-4 hover:bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                          {student.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <h4 className="text-sm font-medium text-gray-900">{student.name}</h4>
                          <p className="text-xs text-gray-500">{student.rollNo} • {student.branch}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleAttendanceToggle(student.id)}
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                            student.present
                              ? 'bg-green-100 text-green-800 hover:bg-green-200'
                              : 'bg-red-100 text-red-800 hover:bg-red-200'
                          }`}
                        >
                          {student.present ? (
                            <>
                              <CheckCircle size={14} className="mr-1" />
                              Present
                            </>
                          ) : (
                            <>
                              <XCircle size={14} className="mr-1" />
                              Absent
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Statistics & Recent Records */}
          <div className="space-y-6">
            {/* Today's Summary */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Today's Summary</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Total Students</span>
                  <span className="text-lg font-semibold text-gray-900">{filteredStudents.length}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Present</span>
                  <span className="text-lg font-semibold text-green-600">{filteredStudents.filter(s => s.present).length}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Absent</span>
                  <span className="text-lg font-semibold text-red-600">{filteredStudents.filter(s => !s.present).length}</span>
                </div>
                <div className="pt-2 border-t border-gray-200">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-700">Attendance Rate</span>
                    <span className="text-xl font-bold text-blue-600">
                      {filteredStudents.length > 0 
                        ? ((filteredStudents.filter(s => s.present).length / filteredStudents.length) * 100).toFixed(1)
                        : '0'
                      }%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Attendance Records */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Records</h3>
              <div className="space-y-3">
                {attendanceRecords.slice(0, 5).map((record, index) => (
                  <div key={index} className="flex justify-between items-center py-2 border-b border-gray-100 last:border-b-0">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{record.subject}</p>
                      <p className="text-xs text-gray-500">{new Date(record.date).toLocaleDateString()}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-semibold ${record.percentage >= 90 ? 'text-green-600' : record.percentage >= 75 ? 'text-yellow-600' : 'text-red-600'}`}>
                        {record.percentage}%
                      </p>
                      <p className="text-xs text-gray-500">{record.presentStudents}/{record.totalStudents}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}