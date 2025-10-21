import { supabaseAdmin } from './supabase';

export interface AuditLogEntry {
  userId: string;
  userEmail: string;
  userRole: 'teacher' | 'admin' | 'staff';
  action: string;
  resource: string;
  resourceId?: string;
  details?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  sessionId?: string;
  success?: boolean;
  errorMessage?: string;
}

// Common audit actions
export const AUDIT_ACTIONS = {
  // Authentication
  LOGIN: 'login',
  LOGOUT: 'logout',
  LOGIN_FAILED: 'failed_login',
  
  // Data Access
  VIEW: 'view_details',
  SEARCH: 'search_list',
  LIST: 'list',
  FILTER: 'filter',
  
  // Data Export
  EXPORT: 'export_data',
  DOWNLOAD: 'download',
  PRINT: 'print',
  
  // Data Modification
  CREATE: 'create',
  UPDATE: 'update_details',
  DELETE: 'delete',
  BULK_UPDATE: 'bulk_update',
  
  // System Actions
  SETTINGS_CHANGE: 'settings_change',
  PASSWORD_CHANGE: 'password_change',
  DATA_CLEANUP: 'data_cleanup',
  
  // Analytics
  ANALYTICS_VIEW: 'view_analytics',
  REPORT_GENERATE: 'report_generate',
  PAGE_VISIT: 'page_visit'
} as const;

// Common audit resources
export const AUDIT_RESOURCES = {
  // Student Related
  STUDENT_PROFILE: 'student',
  STUDENT_LIST: 'students',
  STUDENT_SEARCH: 'students_excel',
  STUDENT_EXPORT: 'student_export',
  
  // Attendance Related
  ATTENDANCE_RECORD: 'attendance_record',
  ATTENDANCE_LIST: 'attendance_list',
  ATTENDANCE_REPORT: 'attendance_report',
  
  // Analytics
  DASHBOARD: 'dashboard',
  DASHBOARD_EXCEL: 'dashboard_excel',
  ANALYTICS: 'analytics',
  REPORTS: 'reports',
  
  // System
  SETTINGS: 'settings',
  DATA_QUALITY: 'data_quality',
  AUDIT_LOGS: 'audit_logs',
  PAGE: 'page',
  
  // Authentication
  AUTH: 'auth'
} as const;

class SupabaseAuditLogger {
  private static instance: SupabaseAuditLogger;
  
  private constructor() {}
  
  public static getInstance(): SupabaseAuditLogger {
    if (!SupabaseAuditLogger.instance) {
      SupabaseAuditLogger.instance = new SupabaseAuditLogger();
    }
    return SupabaseAuditLogger.instance;
  }

  /**
   * Log an audit event to Supabase
   */
  public async log(entry: AuditLogEntry): Promise<void> {
    try {
      // Validate required fields
      if (!entry.userId || !entry.userEmail || !entry.userRole || !entry.action || !entry.resource) {
        console.warn('Audit log skipped: Missing required fields', entry);
        return;
      }

      // Skip logging for invalid user IDs that don't match UUID format
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(entry.userId)) {
        console.warn('Audit log skipped: Invalid user ID format:', entry.userId);
        return;
      }

      const insertData = {
        user_id: entry.userId,
        user_email: entry.userEmail,
        user_role: entry.userRole,
        action: entry.action,
        resource: entry.resource,
        resource_id: entry.resourceId || null,
        details: entry.details || null,
        ip_address: entry.ipAddress || null,
        user_agent: entry.userAgent || null,
        session_id: entry.sessionId || null,
        success: entry.success ?? true,
        error_message: entry.errorMessage || null,
        timestamp: new Date().toISOString()
      };

      const { error } = await supabaseAdmin
        .from('audit_logs')
        .insert(insertData);

      if (error) {
        throw error;
      }
    } catch (error: any) {
      // Log audit errors to console but don't throw to avoid breaking main functionality
      const errorMessage = error?.message || 'Unknown error';
      const errorDetails = error?.details || error?.hint || '';
      
      console.error('Supabase audit logging failed:', {
        message: errorMessage,
        details: errorDetails,
        hint: error?.hint || '',
        code: error?.code || ''
      });

      // For development, log more details
      if (process.env.NODE_ENV === 'development') {
        console.error('Full audit error:', error);
        console.error('Attempted to log:', entry);
      }
    }
  }

  /**
   * Log authentication events with simplified interface
   */
  async logAuthEvent(data: {
    user?: { id: string; email: string; role: string };
    action: 'login' | 'logout' | 'failed_login';
    ipAddress?: string;
    userAgent?: string;
    success?: boolean;
    errorMessage?: string;
  }): Promise<void> {
    await this.log({
      userId: data.user?.id || 'unknown',
      userEmail: data.user?.email || 'unknown',
      userRole: (data.user?.role as 'teacher' | 'admin' | 'staff') || 'teacher',
      action: data.action,
      resource: AUDIT_RESOURCES.AUTH,
      details: { errorMessage: data.errorMessage },
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
      success: data.success ?? true,
      errorMessage: data.errorMessage
    });
  }

  /**
   * Log data access with simplified interface
   */
  async logDataAccess(data: {
    user: { id: string; email: string; role: string };
    resource: string;
    resourceId?: string;
    action: string;
    details?: any;
    ipAddress?: string;
    success?: boolean;
    errorMessage?: string;
  }): Promise<void> {
    await this.log({
      userId: data.user.id,
      userEmail: data.user.email,
      userRole: data.user.role as 'teacher' | 'admin' | 'staff',
      action: data.action,
      resource: data.resource,
      resourceId: data.resourceId,
      details: data.details,
      ipAddress: data.ipAddress,
      success: data.success ?? true,
      errorMessage: data.errorMessage
    });
  }

  /**
   * Log page visits
   */
  async logPageVisit(data: {
    user: { id: string; email: string; role: string };
    page: string;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<void> {
    await this.log({
      userId: data.user.id,
      userEmail: data.user.email,
      userRole: data.user.role as 'teacher' | 'admin' | 'staff',
      action: AUDIT_ACTIONS.PAGE_VISIT,
      resource: AUDIT_RESOURCES.PAGE,
      resourceId: data.page,
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
      success: true
    });
  }

  /**
   * Log student profile access
   */
  public async logStudentAccess(
    user: { id: string; email: string; role: string },
    studentId: string,
    action: string,
    details?: Record<string, any>,
    request?: { ip?: string; headers?: Record<string, string> }
  ): Promise<void> {
    await this.log({
      userId: user.id,
      userEmail: user.email,
      userRole: user.role as 'teacher' | 'admin' | 'staff',
      action,
      resource: AUDIT_RESOURCES.STUDENT_PROFILE,
      resourceId: studentId,
      details: {
        ...details,
        studentId
      },
      ipAddress: request?.ip,
      userAgent: request?.headers?.['user-agent']
    });
  }

  /**
   * Log student list access
   */
  public async logStudentListAccess(
    user: { id: string; email: string; role: string },
    action: string,
    details?: Record<string, any>,
    request?: { ip?: string; headers?: Record<string, string> }
  ): Promise<void> {
    await this.log({
      userId: user.id,
      userEmail: user.email,
      userRole: user.role as 'teacher' | 'admin' | 'staff',
      action,
      resource: AUDIT_RESOURCES.STUDENT_LIST,
      details,
      ipAddress: request?.ip,
      userAgent: request?.headers?.['user-agent']
    });
  }

  /**
   * Log export/download activities
   */
  public async logExport(
    user: { id: string; email: string; role: string },
    resource: string,
    format: string,
    details?: Record<string, any>,
    request?: { ip?: string; headers?: Record<string, string> }
  ): Promise<void> {
    await this.log({
      userId: user.id,
      userEmail: user.email,
      userRole: user.role as 'teacher' | 'admin' | 'staff',
      action: AUDIT_ACTIONS.EXPORT,
      resource,
      details: {
        ...details,
        format
      },
      ipAddress: request?.ip,
      userAgent: request?.headers?.['user-agent']
    });
  }

  /**
   * Log search activities
   */
  public async logSearch(
    user: { id: string; email: string; role: string },
    resource: string,
    searchTerm: string,
    resultsCount?: number,
    filters?: Record<string, any>,
    request?: { ip?: string; headers?: Record<string, string> }
  ): Promise<void> {
    await this.log({
      userId: user.id,
      userEmail: user.email,
      userRole: user.role as 'teacher' | 'admin' | 'staff',
      action: AUDIT_ACTIONS.SEARCH,
      resource,
      details: {
        searchTerm,
        resultsCount,
        filters
      },
      ipAddress: request?.ip,
      userAgent: request?.headers?.['user-agent']
    });
  }

  /**
   * Get audit logs with filtering (Admin only)
   */
  public async getLogs(filters: {
    startDate?: Date;
    endDate?: Date;
    userId?: string;
    userEmail?: string;
    userRole?: string;
    action?: string;
    resource?: string;
    resourceId?: string;
    success?: boolean;
    page?: number;
    limit?: number;
  } = {}): Promise<{
    logs: any[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    try {
      let query = supabaseAdmin
        .from('audit_logs')
        .select('*', { count: 'exact' });

      // Apply filters
      if (filters.startDate) {
        query = query.gte('timestamp', filters.startDate.toISOString());
      }
      if (filters.endDate) {
        query = query.lte('timestamp', filters.endDate.toISOString());
      }
      if (filters.userId) {
        query = query.eq('user_id', filters.userId);
      }
      if (filters.userEmail) {
        query = query.ilike('user_email', `%${filters.userEmail}%`);
      }
      if (filters.userRole) {
        query = query.eq('user_role', filters.userRole);
      }
      if (filters.action) {
        query = query.eq('action', filters.action);
      }
      if (filters.resource) {
        query = query.eq('resource', filters.resource);
      }
      if (filters.resourceId) {
        query = query.eq('resource_id', filters.resourceId);
      }
      if (filters.success !== undefined) {
        query = query.eq('success', filters.success);
      }

      const page = filters.page || 1;
      const limit = Math.min(filters.limit || 50, 1000);
      const offset = (page - 1) * limit;

      // Execute query with pagination
      const { data, error, count } = await query
        .order('timestamp', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        throw error;
      }

      return {
        logs: data || [],
        total: count || 0,
        page,
        totalPages: Math.ceil((count || 0) / limit)
      };
    } catch (error) {
      console.error('Failed to get audit logs:', error);
      return { logs: [], total: 0, page: 1, totalPages: 0 };
    }
  }

  /**
   * Get stats with the expected format for admin dashboard
   */
  async getStatsForAdmin(filters: {
    startDate?: Date;
    endDate?: Date;
  } = {}): Promise<{
    totalLogs: number;
    todayLogs: number;
    failedAccessAttempts: number;
    uniqueUsers: number;
    topActions: { action: string; count: number }[];
    topResources: { resource: string; count: number }[];
  }> {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      // Base query with date filters
      let baseQuery = supabaseAdmin.from('audit_logs').select('*', { count: 'exact' });
      if (filters.startDate) {
        baseQuery = baseQuery.gte('timestamp', filters.startDate.toISOString());
      }
      if (filters.endDate) {
        baseQuery = baseQuery.lte('timestamp', filters.endDate.toISOString());
      }

      // Get total logs
      const { count: totalLogs } = await baseQuery;

      // Get today's logs
      const { count: todayLogs } = await supabaseAdmin
        .from('audit_logs')
        .select('*', { count: 'exact' })
        .gte('timestamp', today.toISOString())
        .lt('timestamp', tomorrow.toISOString());

      // Get failed access attempts
      let failedQuery = supabaseAdmin
        .from('audit_logs')
        .select('*', { count: 'exact' })
        .eq('success', false);
      
      if (filters.startDate) {
        failedQuery = failedQuery.gte('timestamp', filters.startDate.toISOString());
      }
      if (filters.endDate) {
        failedQuery = failedQuery.lte('timestamp', filters.endDate.toISOString());
      }

      const { count: failedAccessAttempts } = await failedQuery;

      // Get unique users count
      const { data: uniqueUsersData } = await supabaseAdmin
        .from('audit_logs')
        .select('user_id')
        .neq('user_id', 'unknown');
      
      const uniqueUsers = new Set(uniqueUsersData?.map(log => log.user_id) || []).size;

      // Get top actions and resources (simplified for now)
      const topActions = [
        { action: 'login', count: 0 },
        { action: 'view_details', count: 0 },
        { action: 'search_list', count: 0 },
        { action: 'page_visit', count: 0 }
      ];

      const topResources = [
        { resource: 'students', count: 0 },
        { resource: 'dashboard', count: 0 },
        { resource: 'auth', count: 0 },
        { resource: 'page', count: 0 }
      ];

      return {
        totalLogs: totalLogs || 0,
        todayLogs: todayLogs || 0,
        failedAccessAttempts: failedAccessAttempts || 0,
        uniqueUsers,
        topActions,
        topResources
      };
    } catch (error) {
      console.error('Failed to get audit stats:', error);
      return {
        totalLogs: 0,
        todayLogs: 0,
        failedAccessAttempts: 0,
        uniqueUsers: 0,
        topActions: [],
        topResources: []
      };
    }
  }
}

export const auditLogger = SupabaseAuditLogger.getInstance();