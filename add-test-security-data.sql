-- Add test security events and audit logs for the admin dashboard
-- Run this in Supabase SQL Editor

-- Insert test security events
INSERT INTO security_logs (
    event_type,
    severity_level,
    ip_address,
    user_agent,
    event_details,
    created_at
) VALUES 
-- Recent login event
(
    'login_attempt',
    'medium',
    '192.168.1.100',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    '{"username": "admin", "success": true, "method": "password"}'::jsonb,
    NOW() - INTERVAL '5 minutes'
),
-- Failed login attempt
(
    'failed_login',
    'high',
    '192.168.1.105',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    '{"username": "unknown", "reason": "invalid_credentials", "attempts": 3}'::jsonb,
    NOW() - INTERVAL '15 minutes'
),
-- Rate limit exceeded
(
    'rate_limit_exceeded',
    'medium',
    '10.0.0.50',
    'curl/7.68.0',
    '{"endpoint": "/api/auth/login", "attempts": 10, "window": "15min"}'::jsonb,
    NOW() - INTERVAL '30 minutes'
),
-- Suspicious activity
(
    'suspicious_activity',
    'high',
    '203.0.113.42',
    'Bot/1.0',
    '{"reason": "unusual_user_agent", "endpoint": "/api/students/excel"}'::jsonb,
    NOW() - INTERVAL '1 hour'
),
-- Data access event
(
    'data_access',
    'low',
    '192.168.1.100',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    '{"resource": "student_data", "action": "export", "user": "admin"}'::jsonb,
    NOW() - INTERVAL '2 hours'
);

-- Insert test audit logs
INSERT INTO audit_logs (
    user_id,
    user_email,
    user_role,
    action,
    resource,
    resource_id,
    details,
    ip_address,
    user_agent,
    success,
    timestamp
) VALUES 
-- Admin login
(
    '550e8400-e29b-41d4-a716-446655440000',
    'admin@school.edu',
    'admin',
    'login',
    'auth',
    NULL,
    '{"login_method": "password", "remember_me": false}'::jsonb,
    '192.168.1.100',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    true,
    NOW() - INTERVAL '5 minutes'
),
-- Student data access
(
    '550e8400-e29b-41d4-a716-446655440000',
    'admin@school.edu',
    'admin',
    'view_details',
    'students',
    'student_123',
    '{"search_term": "", "filters": {}, "results_count": 19}'::jsonb,
    '192.168.1.100',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    true,
    NOW() - INTERVAL '10 minutes'
),
-- Settings update
(
    '550e8400-e29b-41d4-a716-446655440000',
    'admin@school.edu',
    'admin',
    'update_settings',
    'user_settings',
    'preferences',
    '{"updated_sections": ["preferences", "security"]}'::jsonb,
    '192.168.1.100',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    true,
    NOW() - INTERVAL '20 minutes'
),
-- Teacher login
(
    '550e8400-e29b-41d4-a716-446655440001',
    'teacher@school.edu',
    'teacher',
    'login',
    'auth',
    NULL,
    '{"login_method": "password", "remember_me": true}'::jsonb,
    '192.168.1.101',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    true,
    NOW() - INTERVAL '1 hour'
),
-- Failed login attempt
(
    'unknown',
    'unknown@invalid.com',
    'teacher',
    'failed_login',
    'auth',
    NULL,
    '{"reason": "invalid_credentials", "attempted_username": "wronguser"}'::jsonb,
    '192.168.1.105',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    false,
    NOW() - INTERVAL '2 hours'
);

-- Verify the data was inserted
SELECT 'Security Events' as table_name, COUNT(*) as count FROM security_logs
UNION ALL
SELECT 'Audit Logs' as table_name, COUNT(*) as count FROM audit_logs;