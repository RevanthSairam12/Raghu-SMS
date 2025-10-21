-- Simple fix for user passwords
-- Run this in Supabase SQL Editor

-- First, clean up existing data
DELETE FROM user_preferences;
DELETE FROM users;

-- Insert users with proper bcrypt hashes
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
-- Admin user (password: admin123)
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
-- Teacher user (password: teacher123)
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
-- Demo user (password: teacher123)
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

-- Insert basic user preferences (without complex JSON)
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
    ARRAY[]::uuid[],
    '{"theme": "light"}'::jsonb,
    NOW(),
    NOW()
),
-- Teacher preferences  
(
    '550e8400-e29b-41d4-a716-446655440001',
    ARRAY[]::uuid[],
    '{"theme": "light"}'::jsonb,
    NOW(),
    NOW()
),
-- Demo user preferences
(
    '123e4567-e89b-12d3-a456-426614174000',
    ARRAY[]::uuid[],
    '{"theme": "light"}'::jsonb,
    NOW(),
    NOW()
);

-- Verify users were created
SELECT username, email, role, full_name, is_active FROM users ORDER BY username;