-- Check total security logs
SELECT COUNT(*) as total_security_logs FROM security_logs;

-- Check event types and their counts
SELECT event_type, COUNT(*) as count FROM security_logs GROUP BY event_type ORDER BY count DESC;

-- Show latest 10 security events
SELECT 
    id,
    user_id,
    username,
    event_type,
    description,
    ip_address,
    user_agent,
    created_at
FROM security_logs 
ORDER BY created_at DESC 
LIMIT 10;

-- Check audit logs count
SELECT COUNT(*) as total_audit_logs FROM audit_logs;

-- Show latest audit logs
SELECT 
    id,
    user_id,
    action,
    table_name,
    record_id,
    changes,
    created_at
FROM audit_logs 
ORDER BY created_at DESC 
LIMIT 5;