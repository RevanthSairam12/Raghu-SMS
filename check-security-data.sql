-- Check if security data exists in the database
-- Run this in Supabase SQL Editor to verify data

-- Check security_logs table
SELECT 'Security Logs' as table_name, COUNT(*) as total_events FROM security_logs;

-- Check audit_logs table  
SELECT 'Audit Logs' as table_name, COUNT(*) as total_events FROM audit_logs;

-- Show recent security events (if any)
SELECT 
    event_type, 
    severity_level, 
    ip_address, 
    created_at,
    event_details
FROM security_logs 
ORDER BY created_at DESC 
LIMIT 5;

-- Show recent audit logs (if any)
SELECT 
    user_email,
    action,
    resource,
    success,
    timestamp
FROM audit_logs 
ORDER BY timestamp DESC 
LIMIT 5;