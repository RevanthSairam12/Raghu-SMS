-- Check what users exist in the database
-- Run this in Supabase SQL Editor to verify users

SELECT 
    id,
    username, 
    email, 
    role, 
    full_name, 
    department,
    is_active,
    created_at
FROM users 
ORDER BY created_at;

-- Also check if password hashes look correct (first 20 chars only for security)
SELECT 
    username,
    LEFT(password_hash, 20) as password_hash_start,
    LENGTH(password_hash) as hash_length
FROM users
ORDER BY username;