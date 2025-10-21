-- Insert demo user with proper UUID to match the application
-- Run this in Supabase SQL Editor after running the main schema

-- Insert demo user with fixed UUID that matches the application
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
) VALUES (
    '123e4567-e89b-12d3-a456-426614174000', -- Fixed UUID from demo auth
    'demo',
    'demo@demo.com',
    '$2a$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- password: teacher123
    'teacher',
    'Demo User',
    'Computer Science',
    true,
    NOW(),
    NOW()
) ON CONFLICT (id) DO UPDATE SET
    username = EXCLUDED.username,
    email = EXCLUDED.email,
    full_name = EXCLUDED.full_name,
    updated_at = NOW();

-- Insert default preferences for demo user
INSERT INTO user_preferences (
    user_id,
    favorite_students,
    dashboard_settings,
    created_at,
    updated_at
) VALUES (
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
    }',
    NOW(),
    NOW()
) ON CONFLICT (user_id) DO UPDATE SET
    dashboard_settings = EXCLUDED.dashboard_settings,
    updated_at = NOW();