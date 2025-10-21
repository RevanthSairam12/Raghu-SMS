import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

// Client for regular operations (with RLS)
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Admin client for server-side operations (bypasses RLS)
export const supabaseAdmin = supabaseServiceKey 
  ? createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })
  : supabase; // Fallback to regular client if no service key

// Database types for TypeScript
export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          username: string;
          email: string;
          password_hash: string;
          role: 'admin' | 'teacher' | 'staff';
          full_name: string;
          department: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
          last_login: string | null;
        };
        Insert: {
          id?: string;
          username: string;
          email: string;
          password_hash: string;
          role: 'admin' | 'teacher' | 'staff';
          full_name: string;
          department?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
          last_login?: string | null;
        };
        Update: {
          id?: string;
          username?: string;
          email?: string;
          password_hash?: string;
          role?: 'admin' | 'teacher' | 'staff';
          full_name?: string;
          department?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
          last_login?: string | null;
        };
      };
      students: {
        Row: {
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
          student_mobile: string | null;
          address: string;
          mail_id: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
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
          student_mobile?: string | null;
          address: string;
          mail_id: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          roll_no?: string;
          name?: string;
          branch?: string;
          apaar_id?: string;
          mother_name?: string;
          mother_mobile?: string;
          father_name?: string;
          father_mobile?: string;
          gender?: 'Male' | 'Female' | 'Other';
          aadhaar_no?: string;
          dob?: string;
          blood_group?: string;
          student_mobile?: string | null;
          address?: string;
          mail_id?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      audit_logs: {
        Row: {
          id: string;
          user_id: string;
          user_email: string;
          user_role: 'admin' | 'teacher' | 'staff' | 'student';
          action: string;
          resource: string;
          resource_id: string | null;
          details: any;
          ip_address: string | null;
          user_agent: string | null;
          session_id: string | null;
          success: boolean;
          error_message: string | null;
          timestamp: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          user_email: string;
          user_role: 'admin' | 'teacher' | 'staff' | 'student';
          action: string;
          resource: string;
          resource_id?: string | null;
          details?: any;
          ip_address?: string | null;
          user_agent?: string | null;
          session_id?: string | null;
          success?: boolean;
          error_message?: string | null;
          timestamp?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          user_email?: string;
          user_role?: 'admin' | 'teacher' | 'staff' | 'student';
          action?: string;
          resource?: string;
          resource_id?: string | null;
          details?: any;
          ip_address?: string | null;
          user_agent?: string | null;
          session_id?: string | null;
          success?: boolean;
          error_message?: string | null;
          timestamp?: string;
        };
      };
      recent_access: {
        Row: {
          id: string;
          user_id: string;
          student_id: string;
          accessed_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          student_id: string;
          accessed_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          student_id?: string;
          accessed_at?: string;
        };
      };
      user_preferences: {
        Row: {
          id: string;
          user_id: string;
          favorite_students: string[];
          dashboard_settings: any;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          favorite_students?: string[];
          dashboard_settings?: any;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          favorite_students?: string[];
          dashboard_settings?: any;
          created_at?: string;
          updated_at?: string;
        };
      };
      security_logs: {
        Row: {
          id: string;
          event_type: string;
          severity_level: 'low' | 'medium' | 'high' | 'critical';
          ip_address: string;
          user_agent: string | null;
          event_details: any;
          created_at: string;
        };
        Insert: {
          id?: string;
          event_type: string;
          severity_level: 'low' | 'medium' | 'high' | 'critical';
          ip_address: string;
          user_agent?: string | null;
          event_details?: any;
          created_at?: string;
        };
        Update: {
          id?: string;
          event_type?: string;
          severity_level?: 'low' | 'medium' | 'high' | 'critical';
          ip_address?: string;
          user_agent?: string | null;
          event_details?: any;
          created_at?: string;
        };
      };
      user_sessions: {
        Row: {
          id: string;
          token: string;
          user_id: string;
          ip_address: string | null;
          user_agent: string | null;
          expires_at: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          token: string;
          user_id: string;
          ip_address?: string | null;
          user_agent?: string | null;
          expires_at: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          token?: string;
          user_id?: string;
          ip_address?: string | null;
          user_agent?: string | null;
          expires_at?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
  };
}

// Typed clients
export const supabaseTyped = supabase as ReturnType<typeof createClient<Database>>;
export const supabaseAdminTyped = supabaseAdmin as ReturnType<typeof createClient<Database>>;