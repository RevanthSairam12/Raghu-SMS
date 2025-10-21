import CryptoJS from 'crypto-js';
import { NextRequest } from 'next/server';

// Security Configuration
export const SECURITY_CONFIG = {
  // Encryption settings
  ENCRYPTION_KEY: process.env.ENCRYPTION_KEY || 'demo-32-character-encryption-key',
  
  // Rate limiting
  RATE_LIMIT: {
    LOGIN_ATTEMPTS: 5,
    LOGIN_WINDOW: 15 * 60 * 1000, // 15 minutes
    API_REQUESTS: 100,
    API_WINDOW: 15 * 60 * 1000, // 15 minutes
    SENSITIVE_API_REQUESTS: 10,
    SENSITIVE_API_WINDOW: 5 * 60 * 1000, // 5 minutes
  },
  
  // Session security
  SESSION: {
    MAX_AGE: 8 * 60 * 60 * 1000, // 8 hours
    IDLE_TIMEOUT: 30 * 60 * 1000, // 30 minutes
    CONCURRENT_SESSIONS: 3, // Max concurrent sessions per user
  },
  
  // Password security
  PASSWORD: {
    MIN_LENGTH: 8,
    MAX_LENGTH: 128,
    REQUIRE_UPPERCASE: true,
    REQUIRE_LOWERCASE: true,
    REQUIRE_NUMBERS: true,
    REQUIRE_SPECIAL: true,
    BCRYPT_ROUNDS: 12,
    HISTORY_COUNT: 5, // Remember last 5 passwords
  },
  
  // Data classification
  SENSITIVE_FIELDS: [
    'aadhaar_no',
    'student_mobile',
    'mother_mobile',
    'father_mobile',
    'mail_id',
    'address',
    'password_hash'
  ],
  
  // IP Security
  BLOCKED_IPS: new Set<string>(),
  TRUSTED_IPS: new Set<string>(),
  
  // Security headers
  SECURITY_HEADERS: {
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-XSS-Protection': '1; mode=block',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:",
    'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
  }
};

// Data Encryption Service
export class DataEncryption {
  private static encryptionKey = SECURITY_CONFIG.ENCRYPTION_KEY;

  /**
   * Encrypt sensitive data
   */
  static encrypt(data: string): string {
    try {
      const encrypted = CryptoJS.AES.encrypt(data, this.encryptionKey).toString();
      return encrypted;
    } catch (error) {
      console.error('Encryption error:', error);
      throw new Error('Failed to encrypt data');
    }
  }

  /**
   * Decrypt sensitive data
   */
  static decrypt(encryptedData: string): string {
    try {
      const bytes = CryptoJS.AES.decrypt(encryptedData, this.encryptionKey);
      const decrypted = bytes.toString(CryptoJS.enc.Utf8);
      if (!decrypted) {
        throw new Error('Invalid encrypted data');
      }
      return decrypted;
    } catch (error) {
      console.error('Decryption error:', error);
      throw new Error('Failed to decrypt data');
    }
  }

  /**
   * Hash sensitive data (one-way)
   */
  static hash(data: string): string {
    return CryptoJS.SHA256(data + this.encryptionKey).toString();
  }

  /**
   * Encrypt student data fields
   */
  static encryptStudentData(studentData: any): any {
    const encrypted = { ...studentData };
    
    SECURITY_CONFIG.SENSITIVE_FIELDS.forEach(field => {
      if (encrypted[field]) {
        encrypted[field] = this.encrypt(encrypted[field].toString());
      }
    });

    return encrypted;
  }

  /**
   * Decrypt student data fields
   */
  static decryptStudentData(studentData: any): any {
    const decrypted = { ...studentData };
    
    SECURITY_CONFIG.SENSITIVE_FIELDS.forEach(field => {
      if (decrypted[field] && field !== 'password_hash') { // Don't decrypt password hash
        try {
          decrypted[field] = this.decrypt(decrypted[field]);
        } catch (error) {
          console.error(`Failed to decrypt field ${field}:`, error);
          // Keep original value if decryption fails (might be unencrypted legacy data)
        }
      }
    });

    return decrypted;
  }
}

// Rate Limiting Service
export class RateLimitService {
  private static requestCounts = new Map<string, { count: number; resetTime: number }>();

  /**
   * Check if request should be rate limited
   */
  static isRateLimited(
    key: string,
    maxRequests: number,
    windowMs: number
  ): boolean {
    const now = Date.now();
    const record = this.requestCounts.get(key);

    if (!record || now >= record.resetTime) {
      // Reset counter
      this.requestCounts.set(key, {
        count: 1,
        resetTime: now + windowMs
      });
      return false;
    }

    if (record.count >= maxRequests) {
      return true;
    }

    record.count++;
    return false;
  }

  /**
   * Get rate limit info
   */
  static getRateLimitInfo(key: string): { remaining: number; resetTime: number } {
    const record = this.requestCounts.get(key);
    if (!record) {
      return { remaining: 999, resetTime: 0 };
    }

    return {
      remaining: Math.max(0, 100 - record.count),
      resetTime: record.resetTime
    };
  }

  /**
   * Clear rate limit for key
   */
  static clearRateLimit(key: string): void {
    this.requestCounts.delete(key);
  }
}

// IP Security Service
export class IPSecurityService {
  private static suspiciousIPs = new Map<string, { 
    attempts: number; 
    lastAttempt: number; 
    blocked: boolean;
    blockUntil?: number;
  }>();

  /**
   * Check if IP is blocked
   */
  static isBlocked(ip: string): boolean {
    // Check permanent blocks
    if (SECURITY_CONFIG.BLOCKED_IPS.has(ip)) {
      return true;
    }

    // Check temporary blocks
    const record = this.suspiciousIPs.get(ip);
    if (record?.blocked && record.blockUntil) {
      if (Date.now() < record.blockUntil) {
        return true;
      } else {
        // Unblock expired temporary blocks
        record.blocked = false;
        record.blockUntil = undefined;
      }
    }

    return false;
  }

  /**
   * Report suspicious activity
   */
  static reportSuspiciousActivity(ip: string, severity: 'low' | 'medium' | 'high' = 'medium'): void {
    const record = this.suspiciousIPs.get(ip) || {
      attempts: 0,
      lastAttempt: 0,
      blocked: false
    };

    record.attempts++;
    record.lastAttempt = Date.now();

    // Temporary block based on severity and attempts
    if (severity === 'high' || record.attempts >= 10) {
      record.blocked = true;
      record.blockUntil = Date.now() + (24 * 60 * 60 * 1000); // 24 hours
    } else if (record.attempts >= 5) {
      record.blocked = true;
      record.blockUntil = Date.now() + (60 * 60 * 1000); // 1 hour
    }

    this.suspiciousIPs.set(ip, record);
  }

  /**
   * Is IP trusted
   */
  static isTrusted(ip: string): boolean {
    return SECURITY_CONFIG.TRUSTED_IPS.has(ip);
  }
}

// Input Validation Service
export class InputValidation {
  /**
   * Validate password strength
   */
  static validatePassword(password: string): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    const config = SECURITY_CONFIG.PASSWORD;

    if (password.length < config.MIN_LENGTH) {
      errors.push(`Password must be at least ${config.MIN_LENGTH} characters long`);
    }

    if (password.length > config.MAX_LENGTH) {
      errors.push(`Password must be less than ${config.MAX_LENGTH} characters long`);
    }

    if (config.REQUIRE_UPPERCASE && !/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (config.REQUIRE_LOWERCASE && !/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (config.REQUIRE_NUMBERS && !/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    if (config.REQUIRE_SPECIAL && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }

    return { valid: errors.length === 0, errors };
  }

  /**
   * Sanitize input to prevent XSS
   */
  static sanitizeInput(input: string): string {
    return input
      .replace(/[<>]/g, '') // Remove angle brackets
      .replace(/['"]/g, '') // Remove quotes
      .replace(/javascript:/gi, '') // Remove javascript protocol
      .replace(/on\w+=/gi, '') // Remove event handlers
      .trim();
  }

  /**
   * Validate email format
   */
  static validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email) && email.length <= 255;
  }

  /**
   * Validate Indian mobile number
   */
  static validateMobile(mobile: string): boolean {
    const mobileRegex = /^[6-9]\d{9}$/;
    return mobileRegex.test(mobile);
  }

  /**
   * Validate Aadhaar number format
   */
  static validateAadhaar(aadhaar: string): boolean {
    const aadhaarRegex = /^\d{12}$/;
    return aadhaarRegex.test(aadhaar);
  }
}

// Security Event Logger
export class SecurityEventLogger {
  /**
   * Log security event
   */
  static async logSecurityEvent(event: {
    type: 'auth_failure' | 'suspicious_activity' | 'data_breach_attempt' | 'rate_limit_exceeded' | 'unauthorized_access';
    severity: 'low' | 'medium' | 'high' | 'critical';
    ip: string;
    userAgent?: string;
    userId?: string;
    details: any;
    timestamp?: Date;
  }): Promise<void> {
    const logEntry = {
      ...event,
      timestamp: event.timestamp || new Date(),
      id: CryptoJS.lib.WordArray.random(16).toString()
    };

    // Log to console for immediate visibility
    console.warn('🔒 SECURITY EVENT:', logEntry);

    // If critical, log error and could trigger alerts
    if (event.severity === 'critical') {
      console.error('🚨 CRITICAL SECURITY EVENT:', logEntry);
    }

    // Send to API endpoint for persistent storage
    // Use a fire-and-forget approach to avoid blocking middleware
    setImmediate(async () => {
      try {
        const response = await fetch('/api/security/events', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            type: event.type,
            severity: event.severity,
            ip: event.ip,
            userAgent: event.userAgent,
            details: {
              ...event.details,
              userId: event.userId
            }
          })
        });

        if (!response.ok) {
          console.error('Failed to log security event to database:', response.statusText);
        }
      } catch (error) {
        console.error('Error logging security event to database:', error);
        // Don't throw - we don't want to break the middleware for logging failures
      }
    });
  }
}

// Request Security Validator
export class RequestSecurityValidator {
  /**
   * Validate request headers for security
   */
  static validateRequest(request: NextRequest): {
    valid: boolean;
    issues: string[];
    risk: 'low' | 'medium' | 'high';
  } {
    const issues: string[] = [];
    let risk: 'low' | 'medium' | 'high' = 'low';

    const userAgent = request.headers.get('user-agent') || '';
    const origin = request.headers.get('origin');
    const referer = request.headers.get('referer');

    // Check for suspicious user agents
    if (!userAgent || userAgent.length < 10) {
      issues.push('Missing or suspicious user agent');
      risk = 'medium';
    }

    // Check for bot-like behavior
    if (/bot|crawler|spider|scraper/i.test(userAgent)) {
      issues.push('Bot-like user agent detected');
      risk = 'high';
    }

    // Check origin for CSRF protection
    if (request.method !== 'GET' && !origin) {
      issues.push('Missing origin header for non-GET request');
      risk = 'medium';
    }

    // Check content type for API requests
    if (request.method === 'POST' || request.method === 'PUT') {
      const contentType = request.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        issues.push('Invalid or missing content type');
        risk = 'medium';
      }
    }

    return {
      valid: issues.length === 0,
      issues,
      risk
    };
  }
}

export default {
  DataEncryption,
  RateLimitService,
  IPSecurityService,
  InputValidation,
  SecurityEventLogger,
  RequestSecurityValidator,
  SECURITY_CONFIG
};