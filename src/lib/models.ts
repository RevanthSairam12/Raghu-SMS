// Simple interfaces for backward compatibility
// These are now just TypeScript interfaces since we're using Supabase

export interface User {
  id: string;
  username: string;
  email: string;
  password_hash: string;
  role: 'admin' | 'teacher' | 'staff';
  full_name: string;
  department?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  last_login?: string;
}

export interface Student {
  id: string;
  roll_no: string;
  name: string;
  branch: string;
  apaar_id: string;
  mother_name: string;
  mother_mobile: string;
  father_name: string;
  father_mobile: string;
  gender: 'Male' | 'Female' | 'Other';
  aadhaar_no: string;
  dob: string;
  blood_group: string;
  student_mobile?: string;
  address: string;
  mail_id: string;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  user_id: string;
  user_email: string;
  user_role: 'admin' | 'teacher' | 'staff' | 'student';
  action: string;
  resource: string;
  resource_id?: string;
  details?: any;
  ip_address?: string;
  user_agent?: string;
  session_id?: string;
  success: boolean;
  error_message?: string;
  timestamp: string;
}

export interface RecentAccess {
  id: string;
  user_id: string;
  student_id: string;
  accessed_at: string;
}

export interface UserPreferences {
  id: string;
  user_id: string;
  favorite_students: string[];
  dashboard_settings: any;
  created_at: string;
  updated_at: string;
}

// For backward compatibility, these objects can be used for validation
// but actual database operations should use Supabase client directly

export const UserModel = {
  // This is just for compatibility - actual operations use Supabase
  findById: () => { throw new Error('Use Supabase client directly'); },
  findOne: () => { throw new Error('Use Supabase client directly'); },
  find: () => { throw new Error('Use Supabase client directly'); },
  create: () => { throw new Error('Use Supabase client directly'); },
  findByIdAndUpdate: () => { throw new Error('Use Supabase client directly'); },
  countDocuments: () => { throw new Error('Use Supabase client directly'); }
};

export const StudentModel = {
  // This is just for compatibility - actual operations use Supabase
  findById: () => { throw new Error('Use Supabase client directly'); },
  findOne: () => { throw new Error('Use Supabase client directly'); },
  find: () => { throw new Error('Use Supabase client directly'); },
  create: () => { throw new Error('Use Supabase client directly'); },
  findByIdAndUpdate: () => { throw new Error('Use Supabase client directly'); },
  countDocuments: () => { throw new Error('Use Supabase client directly'); },
  aggregate: () => { throw new Error('Use Supabase client directly'); }
};

export const AuditLogModel = {
  // This is just for compatibility - actual operations use Supabase
  create: () => { throw new Error('Use Supabase client directly'); },
  find: () => { throw new Error('Use Supabase client directly'); },
  countDocuments: () => { throw new Error('Use Supabase client directly'); },
  aggregate: () => { throw new Error('Use Supabase client directly'); },
  distinct: () => { throw new Error('Use Supabase client directly'); }
};

export const RecentAccessModel = {
  // This is just for compatibility - actual operations use Supabase
  find: () => { throw new Error('Use Supabase client directly'); },
  findOneAndUpdate: () => { throw new Error('Use Supabase client directly'); }
};

export const UserPreferencesModel = {
  // This is just for compatibility - actual operations use Supabase
  findOne: () => { throw new Error('Use Supabase client directly'); }
};

// Export the models with the same names as before for compatibility
export { UserModel as User };
export { StudentModel as Student };
export { AuditLogModel as AuditLog };
export { RecentAccessModel as RecentAccess };
export { UserPreferencesModel as UserPreferences };