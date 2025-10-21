'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import { 
  BookOpen, 
  Users, 
  UserCheck, 
  Calendar, 
  AlertCircle, 
  LogOut, 
  Search, 
  Settings, 
  Upload, 
  Download, 
  FileText, 
  PieChart,
  ShieldCheck,
  Wrench 
} from 'lucide-react';

interface User {
  id: string;
  username: string;
  email: string;
  role: string;
  fullName: string;
  department?: string;
}

interface DashboardData {
  totalStudents: number;
  branchStats: Array<{
    branch: string;
    totalStudents: number;
    maleCount: number;
    femaleCount: number;
    otherCount: number;
    avgAttendance?: number;
  }>;
  bloodGroupStats: Array<{
    bloodGroup: string;
    count: number;
    percentage: number;
  }>;
  genderDistribution: {
    male: number;
    female: number;
    other: number;
  };
  attendanceOverview: {
    avgAttendance: number;
    lowAttendanceCount: number;
    threshold: number;
  };
}

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Check authentication
        const authResponse = await fetch('/api/auth/me');
        if (!authResponse.ok) {
          router.replace('/login');
          return;
        }
        
        const authData = await authResponse.json();
        setUser(authData.data.user);

        // Fetch dashboard analytics from Excel
        const dashboardResponse = await fetch('/api/dashboard/excel');
        if (dashboardResponse.ok) {
          const dashboardResult = await dashboardResponse.json();
          
          // Transform Excel data to match expected format
          const excelData = dashboardResult.data;
          const transformedData: DashboardData = {
            totalStudents: excelData.totalStudents || 0,
            branchStats: Object.entries(excelData.branchStats || {}).map(([branch, count]) => ({
              branch,
              totalStudents: count as number,
              maleCount: 0, // We can calculate this if needed
              femaleCount: 0,
              otherCount: 0,
              avgAttendance: 0
            })),
            bloodGroupStats: Object.entries(excelData.bloodGroupStats || {}).map(([bloodGroup, count]) => ({
              bloodGroup,
              count: count as number,
              percentage: ((count as number) / (excelData.totalStudents || 1)) * 100
            })),
            genderDistribution: {
              male: (excelData.genderStats?.Male || 0),
              female: (excelData.genderStats?.Female || 0),
              other: (excelData.genderStats?.Other || 0)
            },
            attendanceOverview: {
              avgAttendance: 85.5, // Mock data for now
              lowAttendanceCount: 0,
              threshold: 75
            }
          };
          
          setDashboardData(transformedData);
        }
      } catch (error) {
        console.error('Dashboard data fetch error:', error);
        router.replace('/login');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [router]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      localStorage.removeItem('auth-token');
      router.replace('/login');
    } catch (error) {
      console.error('Logout error:', error);
      // Force redirect even if logout API fails
      router.replace('/login');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar user={user} onLogout={handleLogout} />
      
      {/* Main Content */}
      <div className="flex-1 lg:ml-64">
        <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Welcome back, {user?.fullName || user?.username}!
          </h2>
          <p className="text-gray-600">
            Manage student data, track attendance, and generate reports with ease.
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-blue-100 text-blue-600">
                <Users size={24} />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Students</p>
                <p className="text-2xl font-bold text-gray-900">{dashboardData?.totalStudents?.toLocaleString() || '0'}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-green-100 text-green-600">
                <UserCheck size={24} />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Avg Attendance</p>
                <p className="text-2xl font-bold text-gray-900">{dashboardData?.attendanceOverview?.avgAttendance?.toFixed(1) || '0'}%</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-yellow-100 text-yellow-600">
                <AlertCircle size={24} />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Low Attendance</p>
                <p className="text-2xl font-bold text-gray-900">{dashboardData?.attendanceOverview?.lowAttendanceCount || '0'}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-purple-100 text-purple-600">
                <Calendar size={24} />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Branches</p>
                <p className="text-2xl font-bold text-gray-900">{dashboardData?.branchStats?.length || '0'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Analytics Section */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Student Analytics Overview</h3>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Branch Distribution */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center mb-4">
                <PieChart size={20} className="text-blue-600 mr-2" />
                <h4 className="text-md font-semibold text-gray-900">Branch Distribution</h4>
              </div>
              <div className="space-y-3">
                {dashboardData?.branchStats?.map((branch, index) => {
                  const percentage = dashboardData.totalStudents > 0 
                    ? ((branch.totalStudents / dashboardData.totalStudents) * 100).toFixed(1)
                    : '0';
                  return (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className={`w-3 h-3 rounded-full mr-3 ${
                          index === 0 ? 'bg-blue-500' :
                          index === 1 ? 'bg-green-500' :
                          index === 2 ? 'bg-yellow-500' :
                          index === 3 ? 'bg-purple-500' :
                          index === 4 ? 'bg-red-500' : 'bg-gray-500'
                        }`}></div>
                        <span className="text-sm font-medium text-gray-700">{branch.branch}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm text-gray-600">{branch.totalStudents}</span>
                        <span className="text-xs text-gray-500">({percentage}%)</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Gender Distribution */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center mb-4">
                <Users size={20} className="text-green-600 mr-2" />
                <h4 className="text-md font-semibold text-gray-900">Gender Distribution</h4>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="w-3 h-3 rounded-full bg-blue-500 mr-3"></div>
                    <span className="text-sm font-medium text-gray-700">Male</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-600">{dashboardData?.genderDistribution?.male || 0}</span>
                    <span className="text-xs text-gray-500">
                      ({dashboardData?.totalStudents > 0 
                        ? (((dashboardData?.genderDistribution?.male || 0) / dashboardData.totalStudents) * 100).toFixed(1)
                        : '0'
                      }%)
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="w-3 h-3 rounded-full bg-pink-500 mr-3"></div>
                    <span className="text-sm font-medium text-gray-700">Female</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-600">{dashboardData?.genderDistribution?.female || 0}</span>
                    <span className="text-xs text-gray-500">
                      ({dashboardData?.totalStudents > 0 
                        ? (((dashboardData?.genderDistribution?.female || 0) / dashboardData.totalStudents) * 100).toFixed(1)
                        : '0'
                      }%)
                    </span>
                  </div>
                </div>
                {(dashboardData?.genderDistribution?.other || 0) > 0 && (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="w-3 h-3 rounded-full bg-gray-500 mr-3"></div>
                      <span className="text-sm font-medium text-gray-700">Other</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-gray-600">{dashboardData?.genderDistribution?.other || 0}</span>
                      <span className="text-xs text-gray-500">
                        ({dashboardData?.totalStudents > 0 
                          ? (((dashboardData?.genderDistribution?.other || 0) / dashboardData.totalStudents) * 100).toFixed(1)
                          : '0'
                        }%)
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Blood Group Statistics */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center mb-4">
                <AlertCircle size={20} className="text-red-600 mr-2" />
                <h4 className="text-md font-semibold text-gray-900">Blood Group Distribution</h4>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {dashboardData?.bloodGroupStats?.map((bloodGroup, index) => {
                  const percentage = dashboardData.totalStudents > 0 
                    ? ((bloodGroup.count / dashboardData.totalStudents) * 100).toFixed(1)
                    : '0';
                  return (
                    <div key={index} className="flex items-center justify-between py-1">
                      <div className="flex items-center">
                        <div className={`w-2 h-2 rounded-full mr-3 ${
                          bloodGroup.bloodGroup.includes('A') ? 'bg-red-500' :
                          bloodGroup.bloodGroup.includes('B') ? 'bg-blue-500' :
                          bloodGroup.bloodGroup.includes('AB') ? 'bg-purple-500' :
                          bloodGroup.bloodGroup.includes('O') ? 'bg-green-500' : 'bg-gray-500'
                        }`}></div>
                        <span className="text-sm font-medium text-gray-700">{bloodGroup.bloodGroup || 'Not specified'}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm text-gray-600">{bloodGroup.count}</span>
                        <span className="text-xs text-gray-500">({percentage}%)</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Student Management */}
          <div className="bg-white rounded-lg shadow hover:shadow-md transition-shadow duration-200">
            <div className="p-6">
              <div className="flex items-center mb-4">
                <div className="p-2 rounded-lg bg-blue-100 text-blue-600">
                  <Users size={24} />
                </div>
                <h3 className="ml-3 text-lg font-semibold text-gray-900">Student Management</h3>
              </div>
              <p className="text-gray-600 mb-4">
                Search, view, and manage student profiles and information.
              </p>
              <div className="flex space-x-2">
                <button 
                  onClick={() => router.push('/students')}
                  className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors text-sm font-medium"
                >
                  View Students
                </button>
                <button 
                  onClick={() => router.push('/students')}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors text-sm font-medium"
                >
                  <Search size={16} />
                </button>
              </div>
            </div>
          </div>

          {/* Attendance Management */}
          <div className="bg-white rounded-lg shadow hover:shadow-md transition-shadow duration-200">
            <div className="p-6">
              <div className="flex items-center mb-4">
                <div className="p-2 rounded-lg bg-green-100 text-green-600">
                  <UserCheck size={24} />
                </div>
                <h3 className="ml-3 text-lg font-semibold text-gray-900">Attendance</h3>
              </div>
              <p className="text-gray-600 mb-4">
                Track and analyze student attendance patterns and statistics.
              </p>
              <div className="flex space-x-2">
                <button 
                  onClick={() => router.push('/attendance')}
                  className="flex-1 bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors text-sm font-medium"
                >
                  View Attendance
                </button>
                <button 
                  onClick={() => router.push('/attendance/reports')}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors text-sm font-medium"
                >
                  <PieChart size={16} />
                </button>
              </div>
            </div>
          </div>

          {/* Data Quality */}
          <div className="bg-white rounded-lg shadow hover:shadow-md transition-shadow duration-200">
            <div className="p-6">
              <div className="flex items-center mb-4">
                <div className="p-2 rounded-lg bg-green-100 text-green-600">
                  <ShieldCheck size={24} />
                </div>
                <h3 className="ml-3 text-lg font-semibold text-gray-900">Data Quality</h3>
              </div>
              <p className="text-gray-600 mb-4">
                Validate, clean, and improve the quality of student data.
              </p>
              <div className="flex space-x-2">
                <button 
                  onClick={() => router.push('/data-quality')}
                  className="flex-1 bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors text-sm font-medium"
                >
                  <ShieldCheck size={16} className="inline mr-2" />
                  Validate Data
                </button>
                <button 
                  onClick={() => router.push('/data-quality')}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors text-sm font-medium"
                >
                  <Wrench size={16} />
                </button>
              </div>
            </div>
          </div>

          {/* Analytics & Reports */}
          <div className="bg-white rounded-lg shadow hover:shadow-md transition-shadow duration-200">
            <div className="p-6">
              <div className="flex items-center mb-4">
                <div className="p-2 rounded-lg bg-purple-100 text-purple-600">
                  <PieChart size={24} />
                </div>
                <h3 className="ml-3 text-lg font-semibold text-gray-900">Analytics</h3>
              </div>
              <p className="text-gray-600 mb-4">
                View detailed analytics and generate comprehensive reports.
              </p>
              <div className="flex space-x-2">
                <button className="flex-1 bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 transition-colors text-sm font-medium">
                  View Analytics
                </button>
                <button className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors text-sm font-medium">
                  <FileText size={16} />
                </button>
              </div>
            </div>
          </div>

          {/* Settings */}
          <div className="bg-white rounded-lg shadow hover:shadow-md transition-shadow duration-200">
            <div className="p-6">
              <div className="flex items-center mb-4">
                <div className="p-2 rounded-lg bg-gray-100 text-gray-600">
                  <Settings size={24} />
                </div>
                <h3 className="ml-3 text-lg font-semibold text-gray-900">Settings</h3>
              </div>
              <p className="text-gray-600 mb-4">
                Configure system preferences and manage your account.
              </p>
              <button className="w-full bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700 transition-colors text-sm font-medium">
                Open Settings
              </button>
            </div>
          </div>

          {/* Help & Support */}
          <div className="bg-white rounded-lg shadow hover:shadow-md transition-shadow duration-200">
            <div className="p-6">
              <div className="flex items-center mb-4">
                <div className="p-2 rounded-lg bg-indigo-100 text-indigo-600">
                  <BookOpen size={24} />
                </div>
                <h3 className="ml-3 text-lg font-semibold text-gray-900">Help & Support</h3>
              </div>
              <p className="text-gray-600 mb-4">
                Access documentation, tutorials, and get technical support.
              </p>
              <button className="w-full bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 transition-colors text-sm font-medium">
                Get Help
              </button>
            </div>
          </div>
        </div>

        {/* Analytics Section */}
        {dashboardData && (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Branch Statistics */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">📊 Branch Statistics</h3>
              <div className="space-y-4">
                {dashboardData.branchStats?.map((branch) => (
                  <div key={branch.branch} className="border rounded-lg p-4">
                    <div className="flex justify-between items-center mb-2">
                      <h4 className="font-medium text-gray-900">{branch.branch}</h4>
                      <span className="text-lg font-bold text-blue-600">{branch.totalStudents}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div className="text-center">
                        <p className="text-blue-600 font-medium">{branch.maleCount}</p>
                        <p className="text-gray-500">Male</p>
                      </div>
                      <div className="text-center">
                        <p className="text-pink-600 font-medium">{branch.femaleCount}</p>
                        <p className="text-gray-500">Female</p>
                      </div>
                      <div className="text-center">
                        <p className="text-green-600 font-medium">{branch.otherCount}</p>
                        <p className="text-gray-500">Other</p>
                      </div>
                    </div>
                    {branch.avgAttendance && (
                      <div className="mt-2 pt-2 border-t">
                        <p className="text-xs text-gray-500">Avg Attendance: <span className="font-medium">{branch.avgAttendance}%</span></p>
                      </div>
                    )}
                  </div>
                )) || <p className="text-gray-500">No branch data available</p>}
              </div>
            </div>

            {/* Blood Group Distribution */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">🩸 Blood Group Distribution</h3>
              <div className="grid grid-cols-2 gap-3">
                {dashboardData.bloodGroupStats?.map((bg) => (
                  <div key={bg.bloodGroup} className="flex justify-between items-center p-3 border rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">{bg.bloodGroup}</p>
                      <p className="text-sm text-gray-500">{bg.percentage}% of total</p>
                    </div>
                    <span className="text-lg font-bold text-red-600">{bg.count}</span>
                  </div>
                )) || <p className="text-gray-500 col-span-2">No blood group data available</p>}
              </div>
            </div>
          </div>
        )}

        {/* Getting Started */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-2">🚀 Getting Started</h3>
          <p className="text-blue-800 mb-4">
            Welcome to the Teacher SMS! Here are some quick actions to get you started:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-md p-4 border border-blue-200">
              <h4 className="font-medium text-blue-900 mb-1">1. Import Student Data</h4>
              <p className="text-sm text-blue-700">Upload an Excel file with student information to populate your database.</p>
            </div>
            <div className="bg-white rounded-md p-4 border border-blue-200">
              <h4 className="font-medium text-blue-900 mb-1">2. Set Up Attendance</h4>
              <p className="text-sm text-blue-700">Configure Google Sheets integration for automatic attendance tracking.</p>
            </div>
            <div className="bg-white rounded-md p-4 border border-blue-200">
              <h4 className="font-medium text-blue-900 mb-1">3. Explore Features</h4>
              <p className="text-sm text-blue-700">Browse through student profiles, generate reports, and analyze data.</p>
            </div>
          </div>
        </div>
        </main>
      </div>
    </div>
  );
}
