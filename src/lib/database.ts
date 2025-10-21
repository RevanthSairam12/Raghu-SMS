import { supabase, supabaseAdmin } from './supabase';

// Database configuration
export const DATABASE_TYPE = (process.env.DATABASE_TYPE || 'supabase') as 'supabase';

// Supabase connection (always available)
let supabaseConnection: typeof supabase | null = null;

// Supabase connection function
export async function connectSupabase() {
  if (supabaseConnection) {
    return supabaseConnection;
  }

  try {
    console.log('Connecting to Supabase...');
    
    // Test the connection
    const { data, error } = await supabase
      .from('users')
      .select('count', { count: 'exact', head: true });
    
    if (error) {
      throw error;
    }
    
    console.log('Successfully connected to Supabase');
    supabaseConnection = supabase;
    return supabase;
  } catch (error) {
    console.error('Supabase connection error:', error);
    throw new Error(`Failed to connect to Supabase: ${error}`);
  }
}

// Generic database connection function (now only Supabase)
export async function connectDatabase() {
  return await connectSupabase();
}

// Database initialization (not needed for Supabase but kept for compatibility)
export async function initializeDatabase() {
  try {
    await connectSupabase();
    console.log('Supabase initialized successfully');
  } catch (error) {
    console.error('Supabase initialization error:', error);
    throw error;
  }
}

// Get database connection (returns Supabase client)
export function getDatabaseConnection() {
  return supabaseConnection || supabase;
}

// Close database connections (not needed for Supabase but kept for compatibility)
export async function closeDatabaseConnections(): Promise<void> {
  // Supabase handles connections automatically
  supabaseConnection = null;
  console.log('Supabase connection reference cleared');
}

// Health check function
export async function checkDatabaseHealth(): Promise<{ status: string; database: string; timestamp: Date }> {
  try {
    await connectSupabase();
    
    // Test with a simple query
    const { data, error } = await supabase
      .from('users')
      .select('count', { count: 'exact', head: true });
    
    if (error) {
      throw error;
    }
    
    return {
      status: 'healthy',
      database: 'supabase',
      timestamp: new Date()
    };
  } catch (error) {
    console.error('Database health check failed:', error);
    throw new Error(`Database health check failed: ${error}`);
  }
}

// Export Supabase clients for direct use
export { supabase, supabaseAdmin };