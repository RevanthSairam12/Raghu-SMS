-- Check current user roles and fix admin access
-- Run this in Supabase SQL Editor

-- Check all users and their roles
SELECT username, email, role, full_name, is_active FROM users ORDER BY username;

-- Make sure admin user has admin role
UPDATE users 
SET role = 'admin' 
WHERE username = 'admin';

-- Verify the update
SELECT username, email, role, full_name FROM users WHERE username = 'admin';

-- Also check what user is currently being returned by looking at the table structure
\d users;