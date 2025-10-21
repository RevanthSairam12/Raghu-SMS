'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  BarChart3,
  TrendingUp,
  TrendingDown,
  Calendar,
  Download,
  Users,
  Clock,
  FileText,
  Filter,
  ChevronLeft,
  PieChart
} from 'lucide-react';

interface AttendanceRecord {
  date: string;
  subject: string;
  totalStudents: number;
  presentStudents: number;
  absentStudents: number;
  percentage: number;
}

interface StudentAttendance {
  studentId: string;
  name: string;
  rollNo: string;
  totalClasses: number;
  attendedClasses: number;
  percentage: number;
}

export default function AttendanceReportsPage() {
  const [selectedDateRange, setSelectedDateRange] = useState('last7days');
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [studentAttendance, setStudentAttendance] = useState<StudentAttendance[]>([]);
  
  const router = useRouter();

  const subjects = ['All Subjects', 'Computer Science', 'Mathematics', 'Physics', 'English', 'Chemistry'];

  // Mock data for demonstration
  useEffect(() => {
    const mockRecords: AttendanceRecord[] = [
      { date: '2024-01-08', subject: 'Computer Science', totalStudents: 19, presentStudents: 18, absentStudents: 1, percentage: 94.7 },
      { date: '2024-01-07', subject: 'Mathematics', totalStudents: 19, presentStudents: 17, absentStudents: 2, percentage: 89.5 },
      { date: '2024-01-06', subject: 'Physics', totalStudents: 19, presentStudents: 19, absentStudents: 0, percentage: 100.0 },
      { date: '2024-01-05', subject: 'Computer Science', totalStudents: 19, presentStudents: 16, absentStudents: 3, percentage: 84.2 },
      { date: '2024-01-04', subject: 'English', totalStudents: 19, presentStudents: 18, absentStudents: 1, percentage: 94.7 },
      { date: '2024-01-03', subject: 'Chemistry', totalStudents: 19, presentStudents: 15, absentStudents: 4, percentage: 78.9 },
      { date: '2024-01-02', subject: 'Mathematics', totalStudents: 19, presentStudents: 17, absentStudents: 2, percentage: 89.5 }
    ];

    const mockStudentAttendance: StudentAttendance[] = [
      { studentId: '1', name: 'John Doe', rollNo: '21CS001', totalClasses: 15, attendedClasses: 14, percentage: 93.3 },
      { studentId: '2', name: 'Jane Smith', rollNo: '21CS002', totalClasses: 15, attendedClasses: 15, percentage: 100.0 },
      { studentId: '3', name: 'Bob Johnson', rollNo: '21CS003', totalClasses: 15, attendedClasses: 12, percentage: 80.0 },
      { studentId: '4', name: 'Alice Brown', rollNo: '21CS004', totalClasses: 15, attendedClasses: 13, percentage: 86.7 },
      { studentId: '5', name: 'Charlie Wilson', rollNo: '21CS005', totalClasses: 15, attendedClasses: 14, percentage: 93.3 }
    ];

    setAttendanceRecords(mockRecords);
    setStudentAttendance(mockStudentAttendance);
  }, []);

  const calculateOverallStats = () => {
    if (attendanceRecords.length === 0) return { average: 0, trend: 0, totalClasses: 0 };

    const average = attendanceRecords.reduce((acc, record) => acc + record.percentage, 0) / attendanceRecords.length;
    const recentAvg = attendanceRecords.slice(0, 3).reduce((acc, record) => acc + record.percentage, 0) / Math.min(3, attendanceRecords.length);
    const olderAvg = attendanceRecords.slice(-3).reduce((acc, record) => acc + record.percentage, 0) / Math.min(3, attendanceRecords.length);
    const trend = recentAvg - olderAvg;

    return {
      average: parseFloat(average.toFixed(1)),
      trend: parseFloat(trend.toFixed(1)),
      totalClasses: attendanceRecords.length
    };
  };

  const getSubjectDistribution = () => {
    const distribution: { [key: string]: { total: number, present: number } } = {};
    
    attendanceRecords.forEach(record => {
      if (!distribution[record.subject]) {
        distribution[record.subject] = { total: 0, present: 0 };
      }
      distribution[record.subject].total += record.totalStudents;
      distribution[record.subject].present += record.presentStudents;
    });

    return Object.entries(distribution).map(([subject, data]) => ({
      subject,
      percentage: data.total > 0 ? (data.present / data.total) * 100 : 0,
      totalClasses: data.total / 19 // Assuming 19 students per class
    }));
  };

  const exportReport = (type: 'pdf' | 'csv') => {
    if (type === 'csv') {
      const csvContent = [
        ['Date', 'Subject', 'Total Students', 'Present', 'Absent', 'Percentage'],
        ...attendanceRecords.map(record => [
          record.date,
          record.subject,
          record.totalStudents.toString(),
          record.presentStudents.toString(),
          record.absentStudents.toString(),
          record.percentage.toString()
        ])
      ].map(row => row.join(',')).join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance-report-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    }
    // PDF export would be implemented similar to the student export functionality
  };

  const stats = calculateOverallStats();
  const subjectDistribution = getSubjectDistribution();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => router.push('/attendance')}
                className="flex items-center justify-center w-10 h-10 bg-blue-100 rounded-lg hover:bg-blue-200 transition-colors"
              >
                <ChevronLeft className="h-6 w-6 text-blue-600" />
              </button>
              <div className="flex items-center justify-center w-10 h-10 bg-purple-100 rounded-lg">
                <BarChart3 className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Attendance Reports</h1>
                <p className="text-sm text-gray-600">Analytics and detailed attendance reports</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={() => exportReport('csv')}
                className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-green-600 to-green-700 text-white text-sm font-semibold rounded-lg hover:from-green-700 hover:to-green-800 transition-all duration-200"
              >
                <Download size={16} className="mr-2" />
                Export CSV
              </button>
              <button
                onClick={() => exportReport('pdf')}
                className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white text-sm font-semibold rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-200"
              >
                <FileText size={16} className="mr-2" />
                Export PDF
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Date Range</label>
              <select
                value={selectedDateRange}
                onChange={(e) => setSelectedDateRange(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="last7days">Last 7 days</option>
                <option value="last30days">Last 30 days</option>
                <option value="thismonth">This month</option>
                <option value="lastmonth">Last month</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Subject</label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                {subjects.map(subject => (
                  <option key={subject} value={subject.toLowerCase().replace(' ', '')}>{subject}</option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <button className="w-full px-6 py-2 bg-gradient-to-r from-purple-600 to-purple-700 text-white font-semibold rounded-lg hover:from-purple-700 hover:to-purple-800 transition-all duration-200">
                <Filter size={16} className="inline mr-2" />
                Apply Filters
              </button>
            </div>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Average Attendance</p>
                <p className="text-2xl font-bold text-gray-900">{stats.average}%</p>
              </div>
              <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-lg">
                <BarChart3 className="h-6 w-6 text-blue-600" />
              </div>
            </div>
            <div className="mt-4 flex items-center">
              {stats.trend >= 0 ? (
                <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-500 mr-1" />
              )}
              <span className={`text-sm ${stats.trend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {Math.abs(stats.trend)}% from last period
              </span>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Classes</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalClasses}</p>
              </div>
              <div className="flex items-center justify-center w-12 h-12 bg-green-100 rounded-lg">
                <Calendar className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Best Performance</p>
                <p className="text-2xl font-bold text-green-600">100%</p>
              </div>
              <div className="flex items-center justify-center w-12 h-12 bg-green-100 rounded-lg">
                <TrendingUp className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Active Students</p>
                <p className="text-2xl font-bold text-gray-900">19</p>
              </div>
              <div className="flex items-center justify-center w-12 h-12 bg-purple-100 rounded-lg">
                <Users className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Subject-wise Performance */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Subject-wise Performance</h3>
            <div className="space-y-4">
              {subjectDistribution.map((item, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-gray-900">{item.subject}</span>
                      <span className="text-sm font-semibold text-gray-700">{item.percentage.toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${
                          item.percentage >= 90 ? 'bg-green-500' :
                          item.percentage >= 75 ? 'bg-yellow-500' : 'bg-red-500'
                        }`}
                        style={{ width: `${item.percentage}%` }}
                      ></div>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">{item.totalClasses.toFixed(0)} classes</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Attendance Trends */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Recent Attendance Trends</h3>
            <div className="space-y-4">
              {attendanceRecords.slice(0, 7).map((record, index) => (
                <div key={index} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-b-0">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{record.subject}</p>
                    <p className="text-xs text-gray-500">{new Date(record.date).toLocaleDateString()}</p>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center space-x-2">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        record.percentage >= 90 ? 'bg-green-100 text-green-800' :
                        record.percentage >= 75 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {record.percentage}%
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">{record.presentStudents}/{record.totalStudents}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Student Performance Summary */}
          <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Individual Student Performance</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Roll No</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Classes Attended</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Attendance %</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {studentAttendance.map((student) => (
                    <tr key={student.studentId} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-semibold text-xs mr-3">
                            {student.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="text-sm font-medium text-gray-900">{student.name}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {student.rollNo}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {student.attendedClasses}/{student.totalClasses}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {student.percentage.toFixed(1)}%
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          student.percentage >= 90 ? 'bg-green-100 text-green-800' :
                          student.percentage >= 75 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {student.percentage >= 90 ? 'Excellent' : student.percentage >= 75 ? 'Good' : 'Needs Attention'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}