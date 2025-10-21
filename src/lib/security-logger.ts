import { supabaseAdmin } from './supabase';
import { NextRequest } from 'next/server';

interface User {
  id: string;
  username: string;
  email: string;
  role: string;
}

interface SecurityEventData {
  eventType: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  user?: User;
  ipAddress?: string;
  userAgent?: string;
  details?: Record<string, any>;
}

class SecurityLogger {
  private static instance: SecurityLogger;

  private constructor() {}

  public static getInstance(): SecurityLogger {
    if (!SecurityLogger.instance) {
      SecurityLogger.instance = new SecurityLogger();
    }
    return SecurityLogger.instance;
  }

  /**
   * Get client IP from request
   */
  private getClientIP(request: NextRequest): string {
    const forwarded = request.headers.get('x-forwarded-for');
    const realIP = request.headers.get('x-real-ip');
    const cfConnectingIP = request.headers.get('cf-connecting-ip');
    
    if (forwarded) return forwarded.split(',')[0].trim();
    if (realIP) return realIP;
    if (cfConnectingIP) return cfConnectingIP;
    return request.ip || '127.0.0.1';
  }

  /**
   * Log security event
   */
  public async logEvent(request: NextRequest, data: SecurityEventData): Promise<void> {
    try {
      const logEntry = {
        event_type: data.eventType,
        severity_level: data.severity,
        ip_address: data.ipAddress || this.getClientIP(request),
        user_agent: data.userAgent || request.headers.get('user-agent') || '',
        event_details: {
          ...data.details,
          user: data.user ? {
            username: data.user.username,
            role: data.user.role,
            email: data.user.email
          } : null,
          timestamp: new Date().toISOString(),
          url: request.url,
          method: request.method
        }
      };

      await supabaseAdmin.from('security_logs').insert(logEntry);
      console.log(`Security event logged: ${data.eventType}`);
    } catch (error) {
      console.error('Failed to log security event:', error);
    }
  }

  /**
   * Log data access events
   */
  public async logDataAccess(request: NextRequest, user: User, details: {
    resource: string;
    action: string;
    resourceId?: string;
    searchTerms?: string;
    filters?: Record<string, any>;
    resultsCount?: number;
  }): Promise<void> {
    await this.logEvent(request, {
      eventType: 'data_access',
      severity: 'low',
      user,
      details: {
        resource: details.resource,
        action: details.action,
        resource_id: details.resourceId,
        search_terms: details.searchTerms,
        filters: details.filters,
        results_count: details.resultsCount
      }
    });
  }

  /**
   * Log export/download activities
   */
  public async logExportDownload(request: NextRequest, user: User, details: {
    type: 'export' | 'download';
    format: string;
    resource: string;
    itemCount?: number;
    fileSize?: number;
  }): Promise<void> {
    await this.logEvent(request, {
      eventType: details.type === 'export' ? 'data_export' : 'file_download',
      severity: 'medium',
      user,
      details: {
        export_type: details.type,
        format: details.format,
        resource: details.resource,
        item_count: details.itemCount,
        file_size: details.fileSize
      }
    });
  }

  /**
   * Log settings and profile changes
   */
  public async logSettingsChange(request: NextRequest, user: User, details: {
    settingType: string;
    changes: Record<string, any>;
    previousValues?: Record<string, any>;
  }): Promise<void> {
    await this.logEvent(request, {
      eventType: 'settings_change',
      severity: 'medium',
      user,
      details: {
        setting_type: details.settingType,
        changes: details.changes,
        previous_values: details.previousValues
      }
    });
  }

  /**
   * Log profile views
   */
  public async logProfileView(request: NextRequest, user: User, details: {
    viewedProfile: string;
    profileType: 'own' | 'student' | 'user';
    profileId?: string;
  }): Promise<void> {
    await this.logEvent(request, {
      eventType: 'profile_view',
      severity: 'low',
      user,
      details: {
        viewed_profile: details.viewedProfile,
        profile_type: details.profileType,
        profile_id: details.profileId
      }
    });
  }

  /**
   * Log search activities
   */
  public async logSearch(request: NextRequest, user: User, details: {
    searchType: string;
    query: string;
    filters?: Record<string, any>;
    resultsCount: number;
  }): Promise<void> {
    await this.logEvent(request, {
      eventType: 'search_activity',
      severity: 'low',
      user,
      details: {
        search_type: details.searchType,
        query: details.query,
        filters: details.filters,
        results_count: details.resultsCount
      }
    });
  }

  /**
   * Log unauthorized access attempts
   */
  public async logUnauthorizedAccess(request: NextRequest, details: {
    attemptedResource: string;
    reason: string;
    userInfo?: Partial<User>;
  }): Promise<void> {
    await this.logEvent(request, {
      eventType: 'unauthorized_access',
      severity: 'high',
      details: {
        attempted_resource: details.attemptedResource,
        reason: details.reason,
        user_info: details.userInfo
      }
    });
  }

  /**
   * Log suspicious activities
   */
  public async logSuspiciousActivity(request: NextRequest, details: {
    activityType: string;
    riskLevel: 'low' | 'medium' | 'high';
    description: string;
    user?: User;
  }): Promise<void> {
    await this.logEvent(request, {
      eventType: 'suspicious_activity',
      severity: details.riskLevel === 'low' ? 'medium' : 'high',
      user: details.user,
      details: {
        activity_type: details.activityType,
        risk_level: details.riskLevel,
        description: details.description
      }
    });
  }
}

export const securityLogger = SecurityLogger.getInstance();