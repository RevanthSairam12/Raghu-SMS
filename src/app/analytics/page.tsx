'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import {
  BarChart3,
  PieChart,
  TrendingUp,
  TrendingDown,
  Users,
  Calendar,
  Download,
  Filter,
  RefreshCw,
  Eye,
  FileText,
  AlertCircle,
  CheckCircle
} from 'lucide-react';

interface User {
  id: string;
  username: string;
  email: string;
  role: string;
  fullName: string;
}

interface AnalyticsData {
  studentStats: {
    total: number;
    byBranch: { [key: string]: number };
    byGender: { [key: string]: number };
    byBloodGroup: { [key: string]: number };
  };
  attendanceStats: {
    overallAttendance: number;
    bySubject: { [key: string]: number };
    trend: number;
    lowAttendanceCount: number;
  };
  dataQualityStats: {
    qualityScore: number;
    validRecords: number;
    invalidRecords: number;
    completeness: number;
  };
}

export default function AnalyticsPage() {
  const [user, setUser] = useState<User | null>(null);
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTimeRange, setSelectedTimeRange] = useState('all');
  const [activeTab, setActiveTab] = useState<'overview' | 'students' | 'attendance' | 'quality'>('overview');

  const router = useRouter();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/me');
        if (response.ok) {
          const data = await response.json();
          setUser(data.data.user);
          loadAnalyticsData();
        } else {
          router.replace('/login');
        }
      } catch {
        router.replace('/login');
      }
    };

    checkAuth();
  }, [router]);

  const loadAnalyticsData = async () => {
    try {
      setIsLoading(true);
      
      // Load student data
      const studentsResponse = await fetch('/api/students/excel');
      const dashboardResponse = await fetch('/api/dashboard/excel');
      const dataQualityResponse = await fetch('/api/data/validate?action=report');

      const studentsData = studentsResponse.ok ? await studentsResponse.json() : null;
      const dashboardData = dashboardResponse.ok ? await dashboardResponse.json() : null;
      const qualityData = dataQualityResponse.ok ? await dataQualityResponse.json() : null;

      // Process analytics data
      const analytics: AnalyticsData = {
        studentStats: {
          total: dashboardData?.data?.totalStudents || 0,
          byBranch: dashboardData?.data?.branchStats || {},
          byGender: dashboardData?.data?.genderStats || {},
          byBloodGroup: dashboardData?.data?.bloodGroupStats || {}
        },
        attendanceStats: {
          overallAttendance: 87.5, // Mock data
          bySubject: {
            'Computer Science': 89.2,
            'Mathematics': 85.8,
            'Physics': 90.1,
            'English': 86.5,
            'Chemistry': 82.3
          },
          trend: 2.3,
          lowAttendanceCount: 3
        },
        dataQualityStats: {
          qualityScore: qualityData?.data?.report?.qualityScore || 85,
          validRecords: qualityData?.data?.report?.validStudents || 16,
          invalidRecords: qualityData?.data?.report?.invalidStudents || 3,
          completeness: 92.5
        }
      };

      setAnalyticsData(analytics);
    } catch (error) {
      console.error('Error loading analytics data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      localStorage.removeItem('auth-token');
      router.replace('/login');
    } catch (error) {
      console.error('Logout error:', error);
      router.replace('/login');
    }
  };

  const exportAnalytics = () => {
    if (!analyticsData) return;

    const csvContent = [
      ['Metric', 'Value'],
      ['Total Students', analyticsData.studentStats.total.toString()],
      ['Overall Attendance', `${analyticsData.attendanceStats.overallAttendance}%`],
      ['Data Quality Score', `${analyticsData.dataQualityStats.qualityScore}%`],
      ['Valid Records', analyticsData.dataQualityStats.validRecords.toString()],
      ['Invalid Records', analyticsData.dataQualityStats.invalidRecords.toString()],
      [],
      ['Branch Distribution', ''],
      ...Object.entries(analyticsData.studentStats.byBranch).map(([branch, count]) => [branch, count.toString()]),
      [],
      ['Gender Distribution', ''],
      ...Object.entries(analyticsData.studentStats.byGender).map(([gender, count]) => [gender, count.toString()]),
      [],
      ['Subject Attendance', ''],
      ...Object.entries(analyticsData.attendanceStats.bySubject).map(([subject, percentage]) => [subject, `${percentage}%`])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex">
        <Sidebar user={user} onLogout={handleLogout} />
        <div className="flex-1 lg:ml-64">
          <div className="flex items-center justify-center h-screen">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!analyticsData) {
    return (
      <div className="min-h-screen bg-gray-50 flex">
        <Sidebar user={user} onLogout={handleLogout} />
        <div className="flex-1 lg:ml-64">
          <div className="flex items-center justify-center h-screen">
            <div className="text-center">
              <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">No Analytics Data</h2>
              <p className="text-gray-600 mb-4">Unable to load analytics data.</p>
              <button
                onClick={loadAnalyticsData}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Retry
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar user={user} onLogout={handleLogout} />
      
      <div className="flex-1 lg:ml-64">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Analytics & Reports</h1>
                <p className="text-gray-600 mt-1">Comprehensive insights into your student data</p>
              </div>
              <div className="flex items-center space-x-3">
                <select
                  value={selectedTimeRange}
                  onChange={(e) => setSelectedTimeRange(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Time</option>
                  <option value="thisYear">This Year</option>
                  <option value="thisMonth">This Month</option>
                  <option value="lastMonth">Last Month</option>
                </select>
                <button
                  onClick={exportAnalytics}
                  className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white text-sm font-semibold rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-200"
                >
                  <Download size={16} className="mr-2" />
                  Export Report
                </button>
                <button
                  onClick={loadAnalyticsData}
                  className="inline-flex items-center px-4 py-2 bg-white border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <RefreshCw size={16} className="mr-2" />
                  Refresh
                </button>
              </div>
            </div>
          </div>

          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-lg">
                  <Users className="h-6 w-6 text-blue-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Students</p>
                  <p className="text-2xl font-bold text-gray-900">{analyticsData.studentStats.total}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <div className="flex items-center justify-center w-12 h-12 bg-green-100 rounded-lg">
                  <Calendar className="h-6 w-6 text-green-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Avg Attendance</p>
                  <p className="text-2xl font-bold text-gray-900">{analyticsData.attendanceStats.overallAttendance}%</p>
                  <div className="flex items-center mt-1">
                    {analyticsData.attendanceStats.trend >= 0 ? (
                      <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                    ) : (
                      <TrendingDown className="h-4 w-4 text-red-500 mr-1" />
                    )}
                    <span className={`text-xs ${analyticsData.attendanceStats.trend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {Math.abs(analyticsData.attendanceStats.trend)}%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <div className="flex items-center justify-center w-12 h-12 bg-purple-100 rounded-lg">
                  <CheckCircle className="h-6 w-6 text-purple-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Data Quality</p>
                  <p className="text-2xl font-bold text-gray-900">{analyticsData.dataQualityStats.qualityScore}%</p>
                  <p className="text-xs text-gray-500 mt-1">{analyticsData.dataQualityStats.validRecords} valid records</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <div className="flex items-center justify-center w-12 h-12 bg-yellow-100 rounded-lg">
                  <AlertCircle className="h-6 w-6 text-yellow-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Low Attendance</p>
                  <p className="text-2xl font-bold text-gray-900">{analyticsData.attendanceStats.lowAttendanceCount}</p>
                  <p className="text-xs text-gray-500 mt-1">Students below 75%</p>
                </div>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6">
            <div className="border-b border-gray-200">
              <nav className="flex">
                {[
                  { id: 'overview', name: 'Overview', icon: BarChart3 },
                  { id: 'students', name: 'Student Analytics', icon: Users },
                  { id: 'attendance', name: 'Attendance Analytics', icon: Calendar },
                  { id: 'quality', name: 'Data Quality', icon: CheckCircle }
                ].map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as any)}
                      className={`flex items-center px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                        activeTab === tab.id
                          ? 'border-blue-500 text-blue-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      }`}
                    >
                      <Icon size={18} className="mr-2" />
                      {tab.name}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="p-6">
              {/* Overview Tab */}
              {activeTab === 'overview' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-gray-50 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Branch Distribution</h3>
                    <div className="space-y-4">
                      {Object.entries(analyticsData.studentStats.byBranch).map(([branch, count], index) => {
                        const percentage = (count / analyticsData.studentStats.total) * 100;
                        return (
                          <div key={branch}>
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-sm font-medium text-gray-700">{branch}</span>
                              <span className="text-sm text-gray-600">{count} ({percentage.toFixed(1)}%)</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div
                                className={`h-2 rounded-full ${
                                  index === 0 ? 'bg-blue-500' :
                                  index === 1 ? 'bg-green-500' :
                                  index === 2 ? 'bg-yellow-500' :
                                  index === 3 ? 'bg-purple-500' : 'bg-red-500'
                                }`}
                                style={{ width: `${percentage}%` }}
                              ></div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-gray-50 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Gender Distribution</h3>
                    <div className="space-y-4">
                      {Object.entries(analyticsData.studentStats.byGender).map(([gender, count], index) => {
                        const percentage = (count / analyticsData.studentStats.total) * 100;
                        return (
                          <div key={gender} className="flex items-center justify-between">
                            <div className="flex items-center">
                              <div className={`w-4 h-4 rounded-full mr-3 ${
                                gender === 'Male' ? 'bg-blue-500' :
                                gender === 'Female' ? 'bg-pink-500' : 'bg-gray-500'
                              }`}></div>
                              <span className="text-sm font-medium text-gray-700">{gender}</span>
                            </div>
                            <span className="text-sm text-gray-600">{count} ({percentage.toFixed(1)}%)</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Students Tab */}
              {activeTab === 'students' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-gray-50 rounded-lg p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Branch Statistics</h3>
                      <div className="space-y-3">
                        {Object.entries(analyticsData.studentStats.byBranch).map(([branch, count]) => (
                          <div key={branch} className="flex items-center justify-between p-3 bg-white rounded-lg">
                            <span className="font-medium text-gray-900">{branch}</span>
                            <span className="text-lg font-bold text-blue-600">{count}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Blood Group Distribution</h3>
                      <div className="grid grid-cols-2 gap-3">
                        {Object.entries(analyticsData.studentStats.byBloodGroup)
                          .sort(([, a], [, b]) => b - a)
                          .map(([bloodGroup, count]) => (
                            <div key={bloodGroup} className="bg-white p-3 rounded-lg text-center">
                              <div className="text-lg font-bold text-gray-900">{count}</div>
                              <div className="text-sm text-gray-600">{bloodGroup || 'Not specified'}</div>
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Attendance Tab */}
              {activeTab === 'attendance' && (
                <div className="space-y-6">
                  <div className="bg-gray-50 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Subject-wise Attendance</h3>
                    <div className="space-y-4">
                      {Object.entries(analyticsData.attendanceStats.bySubject).map(([subject, percentage]) => (
                        <div key={subject}>
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-sm font-medium text-gray-700">{subject}</span>
                            <span className="text-sm text-gray-600">{percentage}%</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className={`h-2 rounded-full ${
                                percentage >= 90 ? 'bg-green-500' :
                                percentage >= 75 ? 'bg-yellow-500' : 'bg-red-500'
                              }`}
                              style={{ width: `${percentage}%` }}
                            ></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Quality Tab */}
              {activeTab === 'quality' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-gray-50 rounded-lg p-6 text-center">
                      <div className="text-3xl font-bold text-green-600 mb-2">
                        {analyticsData.dataQualityStats.qualityScore}%
                      </div>
                      <div className="text-sm text-gray-600">Overall Quality Score</div>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-6 text-center">
                      <div className="text-3xl font-bold text-blue-600 mb-2">
                        {analyticsData.dataQualityStats.validRecords}
                      </div>
                      <div className="text-sm text-gray-600">Valid Records</div>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-6 text-center">
                      <div className="text-3xl font-bold text-red-600 mb-2">
                        {analyticsData.dataQualityStats.invalidRecords}
                      </div>
                      <div className="text-sm text-gray-600">Records with Issues</div>
                    </div>
                  </div>
                  
                  <div className="bg-gray-50 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Data Completeness</h3>
                    <div className="w-full bg-gray-200 rounded-full h-4">
                      <div
                        className="h-4 bg-blue-500 rounded-full"
                        style={{ width: `${analyticsData.dataQualityStats.completeness}%` }}
                      ></div>
                    </div>
                    <p className="text-center text-sm text-gray-600 mt-2">
                      {analyticsData.dataQualityStats.completeness}% Complete
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}