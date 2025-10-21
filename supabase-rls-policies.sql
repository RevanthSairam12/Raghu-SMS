-- Advanced Row Level Security (RLS) Policies for Teacher SMS System
-- Run this script AFTER the main schema is created and working
-- This provides additional security layers using service role patterns

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE recent_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;

-- Create a custom role claim function for JWT-less authentication
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
AS $$
  SELECT COALESCE(current_setting('app.current_user_role', true), 'anonymous');
$$;

CREATE OR REPLACE FUNCTION get_user_id()
RETURNS TEXT
LANGUAGE SQL
STABLE
AS $$
  SELECT COALESCE(current_setting('app.current_user_id', true), 'anonymous');
$$;

CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
AS $$
  SELECT get_user_role() = 'admin';
$$;

CREATE OR REPLACE FUNCTION is_teacher_or_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
AS $$
  SELECT get_user_role() IN ('admin', 'teacher');
$$;

-- Users Table Policies
CREATE POLICY "Users can read their own data" ON users
  FOR SELECT USING (
    id::text = get_user_id() OR 
    is_admin() OR 
    current_setting('role') = 'service_role'
  );

CREATE POLICY "Only admins can insert users" ON users
  FOR INSERT WITH CHECK (
    is_admin() OR 
    current_setting('role') = 'service_role'
  );

CREATE POLICY "Users can update their own data, admins can update all" ON users
  FOR UPDATE USING (
    id::text = get_user_id() OR 
    is_admin() OR 
    current_setting('role') = 'service_role'
  );

CREATE POLICY "Only admins can delete users" ON users
  FOR DELETE USING (
    is_admin() OR 
    current_setting('role') = 'service_role'
  );

-- Students Table Policies
CREATE POLICY "Teachers and admins can read students" ON students
  FOR SELECT USING (
    is_teacher_or_admin() OR 
    current_setting('role') = 'service_role'
  );

CREATE POLICY "Only admins can insert students" ON students
  FOR INSERT WITH CHECK (
    is_admin() OR 
    current_setting('role') = 'service_role'
  );

CREATE POLICY "Teachers and admins can update students" ON students
  FOR UPDATE USING (
    is_teacher_or_admin() OR 
    current_setting('role') = 'service_role'
  );

CREATE POLICY "Only admins can delete students" ON students
  FOR DELETE USING (
    is_admin() OR 
    current_setting('role') = 'service_role'
  );

-- Audit Logs Policies
CREATE POLICY "Users can read their own audit logs, admins can read all" ON audit_logs
  FOR SELECT USING (
    user_id = get_user_id() OR 
    is_admin() OR 
    current_setting('role') = 'service_role'
  );

CREATE POLICY "Service role can insert audit logs" ON audit_logs
  FOR INSERT WITH CHECK (
    current_setting('role') = 'service_role'
  );

CREATE POLICY "Only service role can update audit logs" ON audit_logs
  FOR UPDATE USING (
    current_setting('role') = 'service_role'
  );

CREATE POLICY "Only admins can delete audit logs" ON audit_logs
  FOR DELETE USING (
    is_admin() OR 
    current_setting('role') = 'service_role'
  );

-- Security Logs Policies (Admin and Service Role Only)
CREATE POLICY "Only admins can read security logs" ON security_logs
  FOR SELECT USING (
    is_admin() OR 
    current_setting('role') = 'service_role'
  );

CREATE POLICY "Only service role can insert security logs" ON security_logs
  FOR INSERT WITH CHECK (
    current_setting('role') = 'service_role'
  );

CREATE POLICY "Only service role can update security logs" ON security_logs
  FOR UPDATE USING (
    current_setting('role') = 'service_role'
  );

CREATE POLICY "Only admins can delete security logs" ON security_logs
  FOR DELETE USING (
    is_admin() OR 
    current_setting('role') = 'service_role'
  );

-- Recent Access Policies
CREATE POLICY "Users can read their own recent access" ON recent_access
  FOR SELECT USING (
    user_id::text = get_user_id() OR 
    is_admin() OR 
    current_setting('role') = 'service_role'
  );

CREATE POLICY "Users can insert their own recent access" ON recent_access
  FOR INSERT WITH CHECK (
    user_id::text = get_user_id() OR 
    is_teacher_or_admin() OR 
    current_setting('role') = 'service_role'
  );

CREATE POLICY "Users can update their own recent access" ON recent_access
  FOR UPDATE USING (
    user_id::text = get_user_id() OR 
    is_admin() OR 
    current_setting('role') = 'service_role'
  );

CREATE POLICY "Users can delete their own recent access" ON recent_access
  FOR DELETE USING (
    user_id::text = get_user_id() OR 
    is_admin() OR 
    current_setting('role') = 'service_role'
  );

-- User Preferences Policies
CREATE POLICY "Users can read their own preferences" ON user_preferences
  FOR SELECT USING (
    user_id::text = get_user_id() OR 
    is_admin() OR 
    current_setting('role') = 'service_role'
  );

CREATE POLICY "Users can insert their own preferences" ON user_preferences
  FOR INSERT WITH CHECK (
    user_id::text = get_user_id() OR 
    current_setting('role') = 'service_role'
  );

CREATE POLICY "Users can update their own preferences" ON user_preferences
  FOR UPDATE USING (
    user_id::text = get_user_id() OR 
    current_setting('role') = 'service_role'
  );

CREATE POLICY "Users can delete their own preferences" ON user_preferences
  FOR DELETE USING (
    user_id::text = get_user_id() OR 
    is_admin() OR 
    current_setting('role') = 'service_role'
  );

-- Security Enhancement: Create function to set user context
CREATE OR REPLACE FUNCTION set_user_context(user_id_param TEXT, user_role_param TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Validate role
  IF user_role_param NOT IN ('admin', 'teacher', 'staff', 'student') THEN
    RAISE EXCEPTION 'Invalid user role: %', user_role_param;
  END IF;
  
  -- Set session variables
  PERFORM set_config('app.current_user_id', user_id_param, false);
  PERFORM set_config('app.current_user_role', user_role_param, false);
END;
$$;

-- Security Enhancement: Create function to clear user context
CREATE OR REPLACE FUNCTION clear_user_context()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  PERFORM set_config('app.current_user_id', '', false);
  PERFORM set_config('app.current_user_role', '', false);
END;
$$;

-- Create a function to validate user permissions for API operations
CREATE OR REPLACE FUNCTION validate_user_operation(
  operation_type TEXT,
  resource_name TEXT,
  resource_owner_id TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  current_role TEXT;
  current_uid TEXT;
BEGIN
  current_role := get_user_role();
  current_uid := get_user_id();
  
  -- Service role bypasses all checks
  IF current_setting('role') = 'service_role' THEN
    RETURN TRUE;
  END IF;
  
  -- Anonymous users have no permissions
  IF current_role = 'anonymous' OR current_uid = 'anonymous' THEN
    RETURN FALSE;
  END IF;
  
  -- Admin has all permissions
  IF current_role = 'admin' THEN
    RETURN TRUE;
  END IF;
  
  -- Teachers can read students and manage their own data
  IF current_role = 'teacher' THEN
    CASE operation_type
      WHEN 'read' THEN
        RETURN resource_name IN ('students', 'users', 'recent_access', 'user_preferences');
      WHEN 'update' THEN
        RETURN resource_name IN ('students', 'recent_access', 'user_preferences') OR
               (resource_name = 'users' AND resource_owner_id = current_uid);
      WHEN 'insert' THEN
        RETURN resource_name IN ('recent_access', 'user_preferences');
      ELSE
        RETURN FALSE;
    END CASE;
  END IF;
  
  -- Staff have limited permissions
  IF current_role = 'staff' THEN
    CASE operation_type
      WHEN 'read' THEN
        RETURN resource_name IN ('students', 'user_preferences') OR
               (resource_name = 'users' AND resource_owner_id = current_uid);
      WHEN 'update' THEN
        RETURN resource_name = 'user_preferences' OR
               (resource_name = 'users' AND resource_owner_id = current_uid);
      WHEN 'insert' THEN
        RETURN resource_name = 'user_preferences';
      ELSE
        RETURN FALSE;
    END CASE;
  END IF;
  
  -- Default deny
  RETURN FALSE;
END;
$$;

-- Create indexes for RLS performance
CREATE INDEX IF NOT EXISTS idx_users_id_text ON users USING btree(id::text);
CREATE INDEX IF NOT EXISTS idx_user_preferences_user_id_text ON user_preferences USING btree(user_id::text);
CREATE INDEX IF NOT EXISTS idx_recent_access_user_id_text ON recent_access USING btree(user_id::text);

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION set_user_context(TEXT, TEXT) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION clear_user_context() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION validate_user_operation(TEXT, TEXT, TEXT) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION get_user_role() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION get_user_id() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION is_admin() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION is_teacher_or_admin() TO authenticated, anon;

-- Log successful RLS setup
DO $$
BEGIN
  RAISE NOTICE 'RLS policies successfully created for Teacher SMS System';
  RAISE NOTICE 'Use set_user_context() in your application to set user context before database operations';
  RAISE NOTICE 'Service role operations will bypass all RLS policies automatically';
END $$;