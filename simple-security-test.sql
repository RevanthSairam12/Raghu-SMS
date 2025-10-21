-- Simple test data for security events
-- Run this in Supabase SQL Editor

-- Insert a few basic security events
INSERT INTO security_logs (event_type, severity_level, ip_address, user_agent, event_details) VALUES 
('login_attempt', 'medium', '192.168.1.1', 'Mozilla/5.0', '{"user": "admin"}'),
('failed_login', 'high', '192.168.1.2', 'Mozilla/5.0', '{"attempts": 3}'),
('rate_limit', 'medium', '192.168.1.3', 'curl/7.0', '{"endpoint": "/api/login"}');

-- Check if data was inserted
SELECT COUNT(*) as total_security_events FROM security_logs;

-- Show the inserted data
SELECT * FROM security_logs ORDER BY created_at DESC;