'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import { 
  ShieldCheck,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Download,
  RefreshCw,
  BarChart3,
  FileText,
  Users,
  AlertCircle,
  Info,
  Wrench,
  Eye,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

interface ValidationIssue {
  field: string;
  value: any;
  issue: string;
  severity: 'error' | 'warning' | 'info';
  suggestion?: string;
}

interface StudentValidationResult {
  student: {
    id: string;
    rollNo: string;
    name: string;
    branch: string;
  };
  isValid: boolean;
  issuesCount: number;
  errorCount: number;
  warningCount: number;
  issues: ValidationIssue[];
}

interface DataQualityReport {
  totalStudents: number;
  validStudents: number;
  invalidStudents: number;
  qualityScore: number;
  fieldStats: {
    [key: string]: {
      completeness: number;
      validEntries: number;
      invalidEntries: number;
      missingEntries: number;
    };
  };
}

interface User {
  id: string;
  username: string;
  email: string;
  role: string;
  fullName: string;
}

interface ValidationData {
  results: StudentValidationResult[];
  report: DataQualityReport;
}

export default function DataQualityPage() {
  const [user, setUser] = useState<User | null>(null);
  const [validationData, setValidationData] = useState<ValidationData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'issues' | 'fields'>('overview');
  const [expandedStudent, setExpandedStudent] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const router = useRouter();

  // Load validation data
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/me');
        if (response.ok) {
          const data = await response.json();
          setUser(data.data.user);
          loadValidationData();
        } else {
          router.replace('/login');
        }
      } catch {
        router.replace('/login');
      }
    };

    checkAuth();
  }, [router]);

  const loadValidationData = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/data/validate');
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setValidationData(data.data);
        }
      }
    } catch (error) {
      console.error('Error loading validation data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCleanupData = async () => {
    try {
      setIsProcessing(true);
      const response = await fetch('/api/data/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cleanup' })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          alert(`Data cleanup completed!\n\nProcessed: ${data.data.cleanupSummary.studentsProcessed} students\nIssues found: ${data.data.cleanupSummary.issuesFound}\nCritical issues fixed: ${data.data.cleanupSummary.criticalIssuesFixed}`);
          // Reload validation data after cleanup
          await loadValidationData();
        }
      }
    } catch (error) {
      console.error('Error during cleanup:', error);
      alert('Error during data cleanup. Please try again.');
    } finally {
      setIsProcessing(false);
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

  const exportValidationReport = async () => {
    try {
      const response = await fetch('/api/data/validate?export=csv');
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `data-validation-report-${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Error exporting report:', error);
    }
  };

  const getSeverityColor = (severity: 'error' | 'warning' | 'info') => {
    switch (severity) {
      case 'error': return 'text-red-600 bg-red-100';
      case 'warning': return 'text-yellow-600 bg-yellow-100';
      case 'info': return 'text-blue-600 bg-blue-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getSeverityIcon = (severity: 'error' | 'warning' | 'info') => {
    switch (severity) {
      case 'error': return <XCircle size={16} className="text-red-600" />;
      case 'warning': return <AlertTriangle size={16} className="text-yellow-600" />;
      case 'info': return <Info size={16} className="text-blue-600" />;
      default: return <Info size={16} className="text-gray-600" />;
    }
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

  if (!validationData) {
    return (
      <div className="min-h-screen bg-gray-50 flex">
        <Sidebar user={user} onLogout={handleLogout} />
        <div className="flex-1 lg:ml-64">
          <div className="flex items-center justify-center h-screen">
            <div className="text-center">
              <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">No Data Found</h2>
              <p className="text-gray-600 mb-4">Unable to load student data for validation.</p>
              <button
                onClick={() => router.push('/dashboard')}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Return to Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const { results, report } = validationData;

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar user={user} onLogout={handleLogout} />
      
      <div className="flex-1 lg:ml-64">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="flex items-center justify-center w-12 h-12 bg-green-100 rounded-lg mr-4">
                  <ShieldCheck className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">Data Quality Management</h1>
                  <p className="text-gray-600 mt-1">Validate, clean, and improve student data quality</p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <button
                  onClick={exportValidationReport}
                  className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white text-sm font-semibold rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-200"
                >
                  <Download size={16} className="mr-2" />
                  Export Report
                </button>
                <button
                  onClick={handleCleanupData}
                  disabled={isProcessing}
                  className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-green-600 to-green-700 text-white text-sm font-semibold rounded-lg hover:from-green-700 hover:to-green-800 transition-all duration-200 disabled:opacity-50"
                >
                  {isProcessing ? (
                    <RefreshCw size={16} className="mr-2 animate-spin" />
                  ) : (
                    <Wrench size={16} className="mr-2" />
                  )}
                  {isProcessing ? 'Processing...' : 'Clean Data'}
                </button>
              </div>
            </div>
          </div>
        {/* Quality Score Card */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Overall Data Quality</h2>
            <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
              report.qualityScore >= 90 ? 'bg-green-100 text-green-800' :
              report.qualityScore >= 75 ? 'bg-yellow-100 text-yellow-800' :
              report.qualityScore >= 60 ? 'bg-orange-100 text-orange-800' : 'bg-red-100 text-red-800'
            }`}>
              {report.qualityScore >= 90 ? <CheckCircle size={16} className="mr-1" /> : 
               report.qualityScore >= 60 ? <AlertTriangle size={16} className="mr-1" /> : 
               <XCircle size={16} className="mr-1" />}
              {report.qualityScore.toFixed(1)}% Quality Score
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">{report.totalStudents}</div>
              <div className="text-sm text-gray-600">Total Students</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{report.validStudents}</div>
              <div className="text-sm text-gray-600">Valid Records</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{report.invalidStudents}</div>
              <div className="text-sm text-gray-600">Records with Issues</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {((report.validStudents / report.totalStudents) * 100).toFixed(1)}%
              </div>
              <div className="text-sm text-gray-600">Validity Rate</div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6">
          <div className="border-b border-gray-200">
            <nav className="flex">
              {[
                { id: 'overview', name: 'Overview', icon: BarChart3 },
                { id: 'issues', name: 'Validation Issues', icon: AlertTriangle },
                { id: 'fields', name: 'Field Statistics', icon: FileText }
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
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Top Issues */}
                  <div className="bg-gray-50 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Most Common Issues</h3>
                    <div className="space-y-3">
                      {results
                        .flatMap(r => r.issues)
                        .reduce((acc: { [key: string]: { count: number; severity: string } }, issue) => {
                          const key = `${issue.field}: ${issue.issue}`;
                          if (!acc[key]) {
                            acc[key] = { count: 0, severity: issue.severity };
                          }
                          acc[key].count++;
                          return acc;
                        }, {})
                        && Object.entries(
                          results
                            .flatMap(r => r.issues)
                            .reduce((acc: { [key: string]: { count: number; severity: string } }, issue) => {
                              const key = `${issue.field}: ${issue.issue}`;
                              if (!acc[key]) {
                                acc[key] = { count: 0, severity: issue.severity };
                              }
                              acc[key].count++;
                              return acc;
                            }, {})
                        )
                        .sort(([, a], [, b]) => b.count - a.count)
                        .slice(0, 5)
                        .map(([issue, data]) => (
                          <div key={issue} className="flex items-center justify-between">
                            <div className="flex items-center">
                              {getSeverityIcon(data.severity as any)}
                              <span className="ml-2 text-sm text-gray-700">{issue}</span>
                            </div>
                            <span className="text-sm font-medium text-gray-900">{data.count}</span>
                          </div>
                        ))}
                    </div>
                  </div>

                  {/* Field Completeness */}
                  <div className="bg-gray-50 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Field Completeness</h3>
                    <div className="space-y-3">
                      {Object.entries(report.fieldStats)
                        .sort(([, a], [, b]) => b.completeness - a.completeness)
                        .slice(0, 6)
                        .map(([field, stats]) => (
                          <div key={field} className="flex items-center justify-between">
                            <span className="text-sm font-medium text-gray-700 capitalize">
                              {field.replace(/([A-Z])/g, ' $1').trim()}
                            </span>
                            <div className="flex items-center space-x-2">
                              <div className="w-20 bg-gray-200 rounded-full h-2">
                                <div
                                  className={`h-2 rounded-full ${
                                    stats.completeness >= 90 ? 'bg-green-500' :
                                    stats.completeness >= 75 ? 'bg-yellow-500' : 'bg-red-500'
                                  }`}
                                  style={{ width: `${stats.completeness}%` }}
                                ></div>
                              </div>
                              <span className="text-sm font-medium text-gray-900 w-12">
                                {stats.completeness.toFixed(0)}%
                              </span>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Issues Tab */}
            {activeTab === 'issues' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Students with Validation Issues ({results.filter(r => !r.isValid).length})
                  </h3>
                </div>
                <div className="space-y-3">
                  {results
                    .filter(r => !r.isValid)
                    .map(result => (
                      <div key={result.student.id} className="bg-gray-50 rounded-lg p-4">
                        <div 
                          className="flex items-center justify-between cursor-pointer"
                          onClick={() => setExpandedStudent(
                            expandedStudent === result.student.id ? null : result.student.id
                          )}
                        >
                          <div className="flex items-center space-x-4">
                            <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-red-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                              {result.student.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <h4 className="font-medium text-gray-900">{result.student.name}</h4>
                              <p className="text-sm text-gray-500">{result.student.rollNo} • {result.student.branch}</p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-4">
                            <div className="flex items-center space-x-2">
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                {result.errorCount} errors
                              </span>
                              {result.warningCount > 0 && (
                                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                                  {result.warningCount} warnings
                                </span>
                              )}
                            </div>
                            {expandedStudent === result.student.id ? 
                              <ChevronUp className="h-5 w-5 text-gray-400" /> : 
                              <ChevronDown className="h-5 w-5 text-gray-400" />
                            }
                          </div>
                        </div>

                        {expandedStudent === result.student.id && (
                          <div className="mt-4 pt-4 border-t border-gray-200">
                            <div className="space-y-2">
                              {result.issues.map((issue, index) => (
                                <div key={index} className="flex items-start space-x-3">
                                  {getSeverityIcon(issue.severity)}
                                  <div className="flex-1">
                                    <div className="flex items-center space-x-2">
                                      <span className="text-sm font-medium text-gray-900 capitalize">
                                        {issue.field.replace(/([A-Z])/g, ' $1').trim()}
                                      </span>
                                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${getSeverityColor(issue.severity)}`}>
                                        {issue.severity}
                                      </span>
                                    </div>
                                    <p className="text-sm text-gray-600">{issue.issue}</p>
                                    {issue.suggestion && (
                                      <p className="text-xs text-blue-600 mt-1">💡 {issue.suggestion}</p>
                                    )}
                                    {issue.value && (
                                      <p className="text-xs text-gray-500 mt-1">Current value: "{issue.value}"</p>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Fields Tab */}
            {activeTab === 'fields' && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-gray-900">Field-by-Field Analysis</h3>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {Object.entries(report.fieldStats).map(([field, stats]) => (
                    <div key={field} className="bg-gray-50 rounded-lg p-6">
                      <h4 className="font-semibold text-gray-900 mb-4 capitalize">
                        {field.replace(/([A-Z])/g, ' $1').trim()}
                      </h4>
                      <div className="space-y-4">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-600">Completeness</span>
                          <span className="font-medium text-gray-900">{stats.completeness.toFixed(1)}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full ${
                              stats.completeness >= 90 ? 'bg-green-500' :
                              stats.completeness >= 75 ? 'bg-yellow-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${stats.completeness}%` }}
                          ></div>
                        </div>
                        <div className="grid grid-cols-3 gap-4 text-sm">
                          <div className="text-center">
                            <div className="font-medium text-green-600">{stats.validEntries}</div>
                            <div className="text-gray-500">Valid</div>
                          </div>
                          <div className="text-center">
                            <div className="font-medium text-yellow-600">{stats.invalidEntries}</div>
                            <div className="text-gray-500">Invalid</div>
                          </div>
                          <div className="text-center">
                            <div className="font-medium text-gray-600">{stats.missingEntries}</div>
                            <div className="text-gray-500">Missing</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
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
