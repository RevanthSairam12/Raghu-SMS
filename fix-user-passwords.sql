-- Fix user passwords with proper bcrypt hashes
-- Run this in Supabase SQL Editor

-- Delete existing users first
DELETE FROM user_preferences WHERE user_id IN (SELECT id FROM users);
DELETE FROM users;

-- Insert users with proper bcrypt password hashes
-- admin123 = $2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj6up0z.WTBu
-- teacher123 = $2a$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi

INSERT INTO users (
    id,
    username,
    email,
    password_hash,
    role,
    full_name,
    department,
    is_active,
    created_at,
    updated_at
) VALUES 
-- Admin user
(
    '550e8400-e29b-41d4-a716-446655440000',
    'admin',
    'admin@school.edu',
    '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj6up0z.WTBu',
    'admin',
    'System Administrator',
    'IT',
    true,
    NOW(),
    NOW()
),
-- Teacher user
(
    '550e8400-e29b-41d4-a716-446655440001',
    'teacher',
    'teacher@school.edu',
    '$2a$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
    'teacher',
    'John Doe',
    'Computer Science',
    true,
    NOW(),
    NOW()
),
-- Demo user (updated to match our authentication code)
(
    '123e4567-e89b-12d3-a456-426614174000',
    'demo',
    'demo@demo.com',
    '$2a$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
    'teacher',
    'Demo User',
    'Computer Science',
    true,
    NOW(),
    NOW()
);

-- Insert user preferences for all users
INSERT INTO user_preferences (
    user_id,
    favorite_students,
    dashboard_settings,
    created_at,
    updated_at
) VALUES 
-- Admin preferences
(
    '550e8400-e29b-41d4-a716-446655440000',
    '{}',
    '{
        "theme": "light",
        "notifications": {
            "email": true,
            "browser": true,
            "attendance": true,
            "reports": true
        },
        "dataDisplay": {
            "itemsPerPage": 50,
            "defaultView": "table",
            "autoRefresh": true
        },
        "security": {
            "twoFactorEnabled": false,
            "sessionTimeout": 30
        }
    }'::jsonb,
    NOW(),
    NOW()
),
-- Teacher preferences
(
    '550e8400-e29b-41d4-a716-446655440001',
    '{}',
    '{
        "theme": "light",
        "notifications": {
            "email": true,
            "browser": true,
            "attendance": true,
            "reports": false
        },
        "dataDisplay": {
            "itemsPerPage": 20,
            "defaultView": "grid",
            "autoRefresh": true
        },
        "security": {
            "twoFactorEnabled": false,
            "sessionTimeout": 30
        }
    }'::jsonb,
    NOW(),
    NOW()
),
-- Demo user preferences
(
    '123e4567-e89b-12d3-a456-426614174000',
    '{}',
    '{
        "theme": "light",
        "notifications": {
            "email": true,
            "browser": true,
            "attendance": true,
            "reports": false
        },
        "dataDisplay": {
            "itemsPerPage": 20,
            "defaultView": "grid",
            "autoRefresh": true
        },
        "security": {
            "twoFactorEnabled": false,
            "sessionTimeout": 30
        }
    }'::jsonb,
    NOW(),
    NOW()
);

-- Verify the users were created
SELECT username, email, role, full_name, is_active FROM users ORDER BY username;