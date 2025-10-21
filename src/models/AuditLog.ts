import mongoose from 'mongoose';

interface IAuditLog extends mongoose.Document {
  userId: string;
  userEmail: string;
  userRole: 'teacher' | 'admin' | 'student';
  action: string;
  resource: string;
  resourceId?: string;
  details?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  timestamp: Date;
  sessionId?: string;
  success: boolean;
  errorMessage?: string;
}

const auditLogSchema = new mongoose.Schema<IAuditLog>({
  userId: {
    type: String,
    required: true,
    index: true
  },
  userEmail: {
    type: String,
    required: true,
    index: true
  },
  userRole: {
    type: String,
    required: true,
    enum: ['teacher', 'admin', 'student'],
    index: true
  },
  action: {
    type: String,
    required: true,
    index: true,
    // Common actions: VIEW, SEARCH, EXPORT, DOWNLOAD, UPDATE, DELETE, LOGIN, LOGOUT
  },
  resource: {
    type: String,
    required: true,
    index: true,
    // Resources: STUDENT_PROFILE, STUDENT_LIST, ATTENDANCE_RECORD, ANALYTICS, SETTINGS, etc.
  },
  resourceId: {
    type: String,
    index: true
    // Specific student ID, attendance record ID, etc.
  },
  details: {
    type: mongoose.Schema.Types.Mixed,
    // Additional context: search terms, export format, filters used, etc.
  },
  ipAddress: {
    type: String,
    index: true
  },
  userAgent: String,
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  sessionId: {
    type: String,
    index: true
  },
  success: {
    type: Boolean,
    required: true,
    default: true,
    index: true
  },
  errorMessage: String
}, {
  timestamps: true,
  collection: 'audit_logs'
});

// Indexes for efficient queries
auditLogSchema.index({ timestamp: -1 }); // Recent activities first
auditLogSchema.index({ userId: 1, timestamp: -1 }); // User activity timeline
auditLogSchema.index({ resource: 1, timestamp: -1 }); // Resource access timeline
auditLogSchema.index({ action: 1, timestamp: -1 }); // Action-based queries
auditLogSchema.index({ userRole: 1, timestamp: -1 }); // Role-based queries
auditLogSchema.index({ resourceId: 1, timestamp: -1 }); // Specific resource access
auditLogSchema.index({ success: 1, timestamp: -1 }); // Error tracking

export const AuditLog = mongoose.models.AuditLog || mongoose.model<IAuditLog>('AuditLog', auditLogSchema);
export type { IAuditLog };