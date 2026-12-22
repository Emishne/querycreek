/**
 * @jest-environment jsdom
 */

describe('Supabase Configuration', () => {
  beforeEach(() => {
    // Set up environment variables for tests
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'test-key';
  });

  afterEach(() => {
    // Clean up environment variables
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  });

  it('should have environment variables configured for testing', () => {
    // This test verifies that the test environment is properly configured
    expect(process.env.NEXT_PUBLIC_SUPABASE_URL).toBe('https://test.supabase.co');
    expect(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY).toBe('test-key');
  });

  it('should not throw errors during client module import when env vars are present', () => {
    // This tests that the lazy initialization prevents build-time errors
    expect(() => {
      require('../lib/supabase/client');
    }).not.toThrow();
  });

  it('should handle missing environment variables gracefully during import', () => {
    // Remove environment variables
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    // The module should still import without throwing (lazy initialization)
    expect(() => {
      require('../lib/supabase/client');
    }).not.toThrow();
  });

  it('should allow build process to complete without environment variables', () => {
    // This is the key test - the module can be imported during build time
    // without environment variables, which was the original problem
    
    // Simulate build environment (no env vars)
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    
    // This should not throw - proving our lazy initialization works
    expect(() => {
      const { createClient } = require('../lib/supabase/client');
      // Just importing should work fine
      expect(createClient).toBeDefined();
      expect(typeof createClient).toBe('function');
    }).not.toThrow();
  });

  it('should be compatible with Next.js build process', () => {
    // Test that module structure is compatible with Next.js
    const { createClient } = require('../lib/supabase/client');
    expect(createClient).toBeDefined();
    expect(typeof createClient).toBe('function');
  });
});
