import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

// User Schema and Model
const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    maxlength: 50
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    maxlength: 100
  },
  passwordHash: {
    type: String,
    required: true,
    select: false // Don't include password in queries by default
  },
  role: {
    type: String,
    enum: ['teacher', 'admin'],
    default: 'teacher',
    required: true
  },
  fullName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  department: {
    type: String,
    trim: true,
    maxlength: 50
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date
  }
}, {
  timestamps: true,
  toJSON: {
    transform: function(doc, ret) {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      delete ret.passwordHash;
      return ret;
    }
  }
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('passwordHash')) return next();
  
  const saltRounds = parseInt(process.env.BCRYPT_ROUNDS || '12');
  this.passwordHash = await bcrypt.hash(this.passwordHash, saltRounds);
  next();
});

// Password verification method
userSchema.methods.comparePassword = async function(candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

// Student Schema and Model
const studentSchema = new mongoose.Schema({
  rollNo: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true,
    maxlength: 20
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  branch: {
    type: String,
    required: true,
    trim: true,
    uppercase: true,
    maxlength: 50
  },
  apaarId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    maxlength: 50
  },
  motherName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  motherMobile: {
    type: String,
    required: true,
    trim: true,
    match: /^[6-9]\d{9}$/ // Indian mobile number pattern
  },
  fatherName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  fatherMobile: {
    type: String,
    required: true,
    trim: true,
    match: /^[6-9]\d{9}$/ // Indian mobile number pattern
  },
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other'],
    required: true
  },
  aadhaarNo: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    match: /^\d{12}$/ // 12-digit Aadhaar number
  },
  dob: {
    type: Date,
    required: true,
    validate: {
      validator: function(value: Date) {
        return value < new Date(); // DOB must be in the past
      },
      message: 'Date of birth must be in the past'
    }
  },
  bloodGroup: {
    type: String,
    required: true,
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
  },
  studentMobile: {
    type: String,
    trim: true,
    match: /^[6-9]\d{9}$/, // Indian mobile number pattern
    sparse: true // Allow multiple null values
  },
  address: {
    type: String,
    required: true,
    trim: true
  },
  mailId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ // Email pattern
  }
}, {
  timestamps: true,
  toJSON: {
    transform: function(doc, ret) {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Indexes for efficient searching
studentSchema.index({ rollNo: 1 });
studentSchema.index({ name: 'text', rollNo: 'text', apaarId: 'text' });
studentSchema.index({ branch: 1 });
studentSchema.index({ apaarId: 1 });
studentSchema.index({ mailId: 1 });

// Attendance Record Schema and Model
const attendanceRecordSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  rollNo: {
    type: String,
    required: true,
    trim: true,
    uppercase: true
  },
  date: {
    type: Date,
    required: true
  },
  isPresent: {
    type: Boolean,
    required: true
  },
  subject: {
    type: String,
    trim: true,
    maxlength: 100
  },
  period: {
    type: String,
    trim: true,
    maxlength: 20
  },
  markedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true,
  toJSON: {
    transform: function(doc, ret) {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Compound index to ensure unique attendance per student per date per subject per period
attendanceRecordSchema.index({ studentId: 1, date: 1, subject: 1, period: 1 }, { unique: true });
attendanceRecordSchema.index({ rollNo: 1, date: 1 });
attendanceRecordSchema.index({ studentId: 1, date: 1 });
attendanceRecordSchema.index({ date: 1 });

// Audit Log Schema and Model
const auditLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  username: {
    type: String,
    required: true,
    trim: true
  },
  action: {
    type: String,
    enum: ['VIEW', 'EDIT', 'DELETE', 'EXPORT', 'LOGIN', 'LOGOUT', 'UPLOAD', 'SEARCH'],
    required: true
  },
  resourceType: {
    type: String,
    enum: ['STUDENT', 'ATTENDANCE', 'USER', 'SYSTEM'],
    required: true
  },
  resourceId: {
    type: mongoose.Schema.Types.ObjectId
  },
  details: {
    type: String,
    trim: true
  },
  ipAddress: {
    type: String,
    trim: true
  },
  userAgent: {
    type: String,
    trim: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
}, {
  toJSON: {
    transform: function(doc, ret) {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Indexes for audit logs
auditLogSchema.index({ userId: 1, timestamp: -1 });
auditLogSchema.index({ action: 1, timestamp: -1 });
auditLogSchema.index({ resourceType: 1, timestamp: -1 });
auditLogSchema.index({ timestamp: -1 });

// User Preferences Schema (for storing user-specific settings)
const userPreferencesSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  theme: {
    type: String,
    enum: ['light', 'dark', 'system'],
    default: 'system'
  },
  language: {
    type: String,
    default: 'en'
  },
  timezone: {
    type: String,
    default: 'Asia/Kolkata'
  },
  dateFormat: {
    type: String,
    default: 'DD/MM/YYYY'
  },
  pageSize: {
    type: Number,
    default: 20,
    min: 10,
    max: 100
  },
  favoriteStudents: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student'
  }]
}, {
  timestamps: true,
  toJSON: {
    transform: function(doc, ret) {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Recent Access Schema (for tracking recently accessed students)
const recentAccessSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  accessedAt: {
    type: Date,
    default: Date.now
  }
}, {
  toJSON: {
    transform: function(doc, ret) {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Compound index to ensure unique user-student combination
recentAccessSchema.index({ userId: 1, studentId: 1 }, { unique: true });
recentAccessSchema.index({ userId: 1, accessedAt: -1 });

// Export models
export const User = mongoose.models.User || mongoose.model('User', userSchema);
export const Student = mongoose.models.Student || mongoose.model('Student', studentSchema);
export const AttendanceRecord = mongoose.models.AttendanceRecord || mongoose.model('AttendanceRecord', attendanceRecordSchema);
export const AuditLog = mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema);
export const UserPreferences = mongoose.models.UserPreferences || mongoose.model('UserPreferences', userPreferencesSchema);
export const RecentAccess = mongoose.models.RecentAccess || mongoose.model('RecentAccess', recentAccessSchema);

// Helper function to ensure all models are initialized
export async function initializeModels() {
  // This function ensures all models are properly registered
  // It's especially useful in serverless environments
  return {
    User,
    Student,
    AttendanceRecord,
    AuditLog,
    UserPreferences,
    RecentAccess
  };
}