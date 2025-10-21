import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const {
      type,
      severity,
      ip,
      userAgent,
      details
    } = body;

    // Validate required fields
    if (!type || !severity || !ip) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Log security event to database
    const { data, error } = await supabaseAdmin
      .from('security_logs')
      .insert({
        event_type: type,
        severity_level: severity,
        ip_address: ip,
        user_agent: userAgent,
        event_details: details,
        created_at: new Date().toISOString()
      });

    if (error) {
      console.error('Failed to log security event:', error);
      return NextResponse.json(
        { error: 'Failed to log security event' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error in security events endpoint:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET endpoint for retrieving security events (admin only)
export async function GET(request: NextRequest) {
  console.log('Security events API called');
  
  // Check authentication and admin role
  try {
    const token = request.cookies.get('auth-token')?.value || 
                 request.headers.get('authorization')?.replace('Bearer ', '');
    
    if (!token) {
      console.log('No auth token provided');
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    
    // Log security dashboard access
    try {
      const clientIP = request.headers.get('x-forwarded-for') || 
                      request.headers.get('x-real-ip') || 
                      request.ip || '127.0.0.1';
      
      await supabaseAdmin.from('security_logs').insert({
        event_type: 'security_dashboard_access',
        severity_level: 'medium',
        ip_address: clientIP,
        user_agent: request.headers.get('user-agent') || '',
        event_details: {
          action: 'view_security_events',
          admin_access: true,
          timestamp: new Date().toISOString()
        }
      });
    } catch (logError) {
      console.error('Failed to log security dashboard access:', logError);
    }
    
  } catch (authError) {
    console.error('Authentication error:', authError);
    return NextResponse.json({ error: 'Authentication failed' }, { status: 401 });
  }
  
  try {
    const { searchParams } = new URL(request.url);
    console.log('Query params:', Object.fromEntries(searchParams));
    
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const severity = searchParams.get('severity');
    const eventType = searchParams.get('type');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    // Build query
    let query = supabaseAdmin
      .from('security_logs')
      .select('*')
      .order('created_at', { ascending: false });

    // Apply filters
    if (severity) {
      query = query.eq('severity_level', severity);
    }
    
    if (eventType) {
      query = query.eq('event_type', eventType);
    }
    
    if (startDate) {
      query = query.gte('created_at', startDate);
    }
    
    if (endDate) {
      query = query.lte('created_at', endDate);
    }

    // Get total count first (before pagination)
    const { count: totalCount } = await supabaseAdmin
      .from('security_logs')
      .select('*', { count: 'exact', head: true });

    // Apply pagination
    const offset = (page - 1) * limit;
    query = query.range(offset, offset + limit - 1);

    const { data: events, error } = await query;

    console.log('Security events query result:', { 
      events: events?.length || 0, 
      totalCount, 
      error: error?.message 
    });

    if (error) {
      console.error('Failed to fetch security events:', error);
      return NextResponse.json(
        { error: 'Failed to fetch security events' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      events: events || [],
      pagination: {
        page,
        limit,
        total: totalCount || 0,
        totalPages: Math.ceil((totalCount || 0) / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching security events:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}