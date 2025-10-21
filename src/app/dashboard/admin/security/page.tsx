'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  ShieldExclamationIcon, 
  ExclamationTriangleIcon, 
  InformationCircleIcon,
  FireIcon,
  EyeIcon,
  CalendarIcon,
  FunnelIcon,
  DocumentArrowDownIcon
} from '@heroicons/react/24/outline';

interface SecurityEvent {
  id: string;
  event_type: string;
  severity_level: 'low' | 'medium' | 'high' | 'critical';
  ip_address: string;
  user_agent: string;
  event_details: any;
  created_at: string;
}

interface SecurityEventFilters {
  severity?: string;
  type?: string;
  startDate?: string;
  endDate?: string;
}

const SecurityDashboard = () => {
  const router = useRouter();
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<SecurityEventFilters>({});
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 0
  });

  // Admin-only authentication check
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/me');
        console.log('Auth response status:', response.status);
        if (!response.ok || response.status === 401) {
          console.log('Not authenticated, redirecting to login');
          router.push('/login');
          return;
        }
        
        const authResponse = await response.json();
        console.log('Auth response:', authResponse);
        
        // Handle the nested response structure from auth/me
        const user = authResponse.data?.user || authResponse;
        console.log('Current user:', user);
        console.log('User role:', user.role);
        
        // Only allow admin users to access security dashboard
        if (user.role !== 'admin') {
          console.log('Access denied: User role is', user.role, 'but admin required');
          alert('Access Denied: Only administrators can view security logs.');
          router.push('/dashboard');
          return;
        }
        
        console.log('Admin authentication successful, loading security dashboard');
      } catch (error) {
        console.error('Authentication check failed:', error);
        router.push('/login');
      }
    };

    checkAuth();
  }, [router]);

  // Fetch security events
  const fetchSecurityEvents = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
        ...filters
      });

      const response = await fetch(`/api/security/events?${queryParams}`);
      console.log('Security API response status:', response.status);
      if (response.ok) {
        const data = await response.json();
        console.log('Security events data:', data);
        console.log('Events count:', data.events?.length || 0);
        setEvents(data.events);
        setPagination(data.pagination);
      } else {
        console.error('Failed to fetch security events:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('Error fetching security events:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSecurityEvents();
  }, [filters, pagination.page]);

  // Get severity icon and color
  const getSeverityDisplay = (severity: string) => {
    switch (severity) {
      case 'critical':
        return {
          icon: <FireIcon className="h-5 w-5" />,
          color: 'text-red-600',
          bgColor: 'bg-red-100',
          label: 'Critical'
        };
      case 'high':
        return {
          icon: <ExclamationTriangleIcon className="h-5 w-5" />,
          color: 'text-orange-600',
          bgColor: 'bg-orange-100',
          label: 'High'
        };
      case 'medium':
        return {
          icon: <ShieldExclamationIcon className="h-5 w-5" />,
          color: 'text-yellow-600',
          bgColor: 'bg-yellow-100',
          label: 'Medium'
        };
      case 'low':
        return {
          icon: <InformationCircleIcon className="h-5 w-5" />,
          color: 'text-blue-600',
          bgColor: 'bg-blue-100',
          label: 'Low'
        };
      default:
        return {
          icon: <InformationCircleIcon className="h-5 w-5" />,
          color: 'text-gray-600',
          bgColor: 'bg-gray-100',
          label: 'Unknown'
        };
    }
  };

  // Format event type display
  const formatEventType = (type: string) => {
    return type.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  // Export security events
  const exportEvents = async () => {
    try {
      // First, log the export activity
      await fetch('/api/security/export-log', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          exportType: 'security_events',
          format: 'csv',
          filters: filters
        })
      });

      const queryParams = new URLSearchParams({
        ...filters,
        limit: '10000' // Export all matching events
      });

      const response = await fetch(`/api/security/events?${queryParams}`);
      if (response.ok) {
        const data = await response.json();
        
        // Convert to CSV
        const csvContent = [
          ['Date/Time', 'Event Type', 'Severity', 'IP Address', 'User Agent', 'Details'].join(','),
          ...data.events.map((event: SecurityEvent) => [
            new Date(event.created_at).toLocaleString(),
            formatEventType(event.event_type),
            event.severity_level,
            event.ip_address,
            `"${event.user_agent || ''}"`,
            `"${JSON.stringify(event.event_details || {})}"`
          ].join(','))
        ].join('\n');

        // Download file
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `security-events-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        console.log('Security events exported successfully');
      }
    } catch (error) {
      console.error('Error exporting events:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-300 rounded mb-4"></div>
          <div className="grid gap-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-20 bg-gray-300 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Security Dashboard</h1>
          <p className="text-gray-600">Monitor security events and threats</p>
        </div>

        {/* Filters */}
        <div className="bg-white p-6 rounded-lg shadow mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <FunnelIcon className="h-5 w-5" />
            Filters
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Severity
              </label>
              <select
                value={filters.severity || ""}
                onChange={(e) => setFilters({...filters, severity: e.target.value || undefined})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">All severities</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Event Type
              </label>
              <select
                value={filters.type || ""}
                onChange={(e) => setFilters({...filters, type: e.target.value || undefined})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">All types</option>
                <option value="auth_failure">Auth Failure</option>
                <option value="suspicious_activity">Suspicious Activity</option>
                <option value="rate_limit_exceeded">Rate Limit</option>
                <option value="unauthorized_access">Unauthorized Access</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Start Date
              </label>
              <input
                type="date"
                value={filters.startDate || ""}
                onChange={(e) => setFilters({...filters, startDate: e.target.value || undefined})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                End Date
              </label>
              <input
                type="date"
                value={filters.endDate || ""}
                onChange={(e) => setFilters({...filters, endDate: e.target.value || undefined})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div className="flex items-end gap-2">
              <button 
                onClick={() => setFilters({})}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-md shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                Clear
              </button>
              <button 
                onClick={exportEvents}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-md shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 flex items-center justify-center"
              >
                <DocumentArrowDownIcon className="h-4 w-4 mr-1" />
                Export
              </button>
            </div>
          </div>
        </div>

        {/* Events List */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Security Events ({pagination.total} total)
          </h2>
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded text-sm">
              <strong>Debug Info:</strong> Found {events.length} events, Total: {pagination.total}
            </div>
            {events.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-gray-500 mb-4">
                  No security events found matching your criteria.
                </div>
                <div className="text-xs text-gray-400">
                  API Status: Check browser console for debug logs
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {events.map((event) => {
                  const severity = getSeverityDisplay(event.severity_level);
                  return (
                    <div 
                      key={event.id} 
                      className="border rounded-lg p-4 hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-full ${severity.bgColor}`}>
                            <span className={severity.color}>
                              {severity.icon}
                            </span>
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-medium text-gray-900">
                                {formatEventType(event.event_type)}
                              </h3>
                              <span className={`px-2 py-1 text-xs font-medium rounded-full ${severity.bgColor} ${severity.color}`}>
                                {severity.label}
                              </span>
                            </div>
                            <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                              <span className="flex items-center gap-1">
                                <CalendarIcon className="h-4 w-4" />
                                {new Date(event.created_at).toLocaleString()}
                              </span>
                              <span>IP: {event.ip_address}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      {event.event_details && (
                        <div className="mt-3 p-3 bg-gray-50 rounded text-sm">
                          <strong>Details:</strong>
                          <pre className="mt-1 text-xs text-gray-700 whitespace-pre-wrap">
                            {JSON.stringify(event.event_details, null, 2)}
                          </pre>
                        </div>
                      )}
                      
                      {event.user_agent && (
                        <div className="mt-2 text-xs text-gray-500">
                          <strong>User Agent:</strong> {event.user_agent}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between mt-6">
                <div className="text-sm text-gray-600">
                  Page {pagination.page} of {pagination.totalPages}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    disabled={pagination.page <= 1}
                    onClick={() => setPagination({...pagination, page: pagination.page - 1})}
                    className="px-3 py-2 text-sm border border-gray-300 rounded-md shadow-sm bg-white text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => setPagination({...pagination, page: pagination.page + 1})}
                    className="px-3 py-2 text-sm border border-gray-300 rounded-md shadow-sm bg-white text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default SecurityDashboard;