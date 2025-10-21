-- Update user passwords with correct bcrypt hashes
-- Run this in Supabase SQL Editor

-- Update admin password (admin123)
UPDATE users 
SET password_hash = '$2b$12$YFRwrOjJt/L2GWcK7hoi4Ot9iFUozZsR0tcgv8uAeMW00unwjMm9y'
WHERE username = 'admin';

-- Update teacher password (teacher123)  
UPDATE users 
SET password_hash = '$2b$12$2ov6iI0Ixa1.fmD91w.QlO6d6C.XuHI/c6E4BAIAA8P7D8LxxFfKW'
WHERE username = 'teacher';

-- Update demo user password (teacher123)
UPDATE users 
SET password_hash = '$2b$12$2ov6iI0Ixa1.fmD91w.QlO6d6C.XuHI/c6E4BAIAA8P7D8LxxFfKW'
WHERE username = 'demo';

-- Verify updates
SELECT username, LEFT(password_hash, 20) as hash_start, LENGTH(password_hash) as hash_length 
FROM users 
ORDER BY username;