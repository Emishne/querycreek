import { NextResponse } from 'next/server';

export async function GET() {
  const start = Date.now();

  try {
    // Dynamic import to prevent build-time issues
    const { createClient } = await import('@/lib/supabase/server');

    // Initialize Supabase client at runtime
    const supabase = await createClient();
    
    // Test database connectivity
    const { data, error } = await supabase
      .from('users')
      .select('count')
      .limit(1);

    const duration = Date.now() - start;

    if (error) {
      return NextResponse.json(
        {
          status: 'unhealthy',
          error: 'Database connectivity failed',
          details: error.message,
          timestamp: new Date().toISOString(),
          duration,
        },
        { status: 503 }
      );
    }

    return NextResponse.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      duration,
      environment: process.env.NODE_ENV,
      database: 'connected',
      version: process.env.npm_package_version || '0.1.0',
    });

  } catch (error) {
    const duration = Date.now() - start;
    
    return NextResponse.json(
      {
        status: 'unhealthy',
        error: error.message,
        timestamp: new Date().toISOString(),
        duration,
        details: 'Failed to initialize database connection or missing environment variables',
      },
      { status: 500 }
    );
  }
}
