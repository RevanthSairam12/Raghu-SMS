-- Ensure admin user has proper admin role and access
-- Run this in Supabase SQL Editor

-- First, check current user roles
SELECT 
    username, 
    email, 
    role, 
    full_name, 
    is_active,
    created_at
FROM users 
ORDER BY username;

-- Update admin user to ensure admin role
UPDATE users 
SET 
    role = 'admin',
    full_name = 'System Administrator',
    is_active = true
WHERE username = 'admin';

-- Verify the admin user is properly set
SELECT 
    username, 
    email, 
    role, 
    full_name, 
    is_active
FROM users 
WHERE username = 'admin';

-- Show count of security events (should be > 0 for testing)
SELECT COUNT(*) as total_security_events FROM security_logs;