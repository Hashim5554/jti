import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types/supabase';
import type { UserRole } from '../types';

const supabaseUrl = 'https://hovpbitodsfarvojjvqh.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvdnBiaXRvZHNmYXJ2b2pqdnFoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Mzc3MzcwMTgsImV4cCI6MjA1MzMxMzAxOH0.La3MbLvfG42MzxJq610pMcQfjsmPgSg2IL4Ws86tB9o';

// Validate environment variables
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

// Create a working Supabase client
const createWorkingClient = () => {
  return createClient<Database>(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
      storageKey: 'jtilms-auth-working' // Completely new storage key
    },
    realtime: {
      params: {
        eventsPerSecond: 10
      }
    }
  });
};

// Export the working client
export const supabase = createWorkingClient();

// Create a fresh client for testing (bypasses any corrupted state)
export const createFreshClient = () => {
  return createClient<Database>(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
      storageKey: 'jtilms-test-auth' // Different storage key for testing
    }
  });
};

// Clear all Supabase-related storage to fix conflicts
export const clearSupabaseStorage = () => {
  try {
    // Clear localStorage
    localStorage.removeItem('jtilms-auth');
    localStorage.removeItem('jtilms-test-auth');
    localStorage.removeItem('jtilms-auth-working');
    localStorage.removeItem('supabase.auth.token');
    
    // Clear sessionStorage
    sessionStorage.removeItem('jtilms-auth');
    sessionStorage.removeItem('jtilms-test-auth');
    sessionStorage.removeItem('jtilms-auth-working');
    sessionStorage.removeItem('supabase.auth.token');
    
    console.log('Supabase storage cleared');
  } catch (error) {
    console.error('Error clearing storage:', error);
  }
};

// Completely reset the Supabase client
export const resetSupabaseClient = () => {
  try {
    // Clear all storage
    clearSupabaseStorage();
    
    // Clear any global references
    const globalKeys = Object.keys(window);
    const supabaseKeys = globalKeys.filter(key => 
      key.includes('supabase') || 
      key.includes('gotrue') || 
      key.includes('jtilms-auth')
    );
    
    supabaseKeys.forEach(key => {
      try {
        delete (window as any)[key];
      } catch (e) {
        // Ignore errors
      }
    });
    
    console.log('Supabase client completely reset');
    
    // Force page reload to clear all instances
    window.location.reload();
  } catch (error) {
    console.error('Error resetting client:', error);
  }
};

// Utility function to check if error is "not found"
export const isNotFoundError = (error: any) => {
  return error?.code === 'PGRST116';
};

// Test database connection and show detailed error
export const testDatabaseConnection = async () => {
  console.log('=== DATABASE CONNECTION TEST ===');
  
  // Clear any conflicting Supabase storage first
  console.log('0. Clearing conflicting Supabase storage...');
  clearSupabaseStorage();
  
  // Check for other Supabase clients
  console.log('0.5. Checking for other Supabase clients...');
  try {
    // Check if there are multiple clients in the global scope
    const globalKeys = Object.keys(window);
    const supabaseKeys = globalKeys.filter(key => key.includes('supabase') || key.includes('gotrue'));
    if (supabaseKeys.length > 0) {
      console.log('Found potential conflicting keys:', supabaseKeys);
      // Try to clear them
      supabaseKeys.forEach(key => {
        try {
          delete (window as any)[key];
        } catch (e) {
          // Ignore errors
        }
      });
      console.log('Cleared conflicting global keys');
    } else {
      console.log('No conflicting global keys found');
    }
  } catch (error) {
    console.log('Could not check global scope:', error);
  }
  
  // Test 0: Check Supabase configuration
  console.log('1. Checking Supabase configuration...');
  console.log('Supabase URL:', supabaseUrl);
  console.log('Supabase Anon Key length:', supabaseAnonKey ? supabaseAnonKey.length : 'MISSING');
  console.log('Supabase client created:', !!supabase);
  
  // Check environment variables
  console.log('Environment VITE_SUPABASE_URL:', import.meta.env.VITE_SUPABASE_URL);
  console.log('Environment VITE_SUPABASE_ANON_KEY length:', import.meta.env.VITE_SUPABASE_ANON_KEY ? import.meta.env.VITE_SUPABASE_ANON_KEY.length : 'MISSING');
  
  // Test 0.5: Check if Supabase service is working at all
  console.log('0.5. Testing Supabase service availability...');
  try {
    const serviceTestPromise = new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.timeout = 5000;
      xhr.onload = () => resolve(xhr.status);
      xhr.onerror = () => reject(new Error('XHR error'));
      xhr.ontimeout = () => reject(new Error('XHR timeout'));
      // Test a different Supabase project to see if service is working
      xhr.open('HEAD', 'https://supabase.com');
      xhr.send();
    });
    
    const status = await serviceTestPromise;
    console.log('Supabase service available: OK (status:', status, ')');
  } catch (error) {
    console.error('Supabase service test failed:', error);
    console.log('This means there might be a global Supabase outage');
  }
  
  if (!supabaseUrl || !supabaseAnonKey) {
    console.error('ERROR: Missing Supabase configuration');
    return false;
  }
  
  // Test 1: Basic browser capabilities
  console.log('1. Testing basic browser capabilities...');
  console.log('fetch available:', typeof fetch !== 'undefined');
  console.log('XMLHttpRequest available:', typeof XMLHttpRequest !== 'undefined');
  console.log('navigator.onLine:', navigator.onLine);
  console.log('User Agent:', navigator.userAgent);
  
  // Test 2: Test if Supabase URL is reachable at all
  console.log('2. Testing Supabase URL reachability...');
  try {
    const urlTestPromise = new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.timeout = 5000;
      xhr.onload = () => resolve(xhr.status);
      xhr.onerror = () => reject(new Error('XHR error'));
      xhr.ontimeout = () => reject(new Error('XHR timeout'));
      // Test the auth endpoint instead of root domain (has proper CORS)
      xhr.open('HEAD', `${supabaseUrl}/auth/v1/`);
      xhr.send();
    });
    
    const status = await urlTestPromise;
    console.log('Supabase URL reachable: OK (status:', status, ')');
  } catch (error) {
    console.error('Supabase URL test failed:', error);
    console.log('This means the Supabase project domain is unreachable');
    return false;
  }
  
  // Test 3: Test Supabase REST endpoint
  console.log('3. Testing Supabase REST endpoint...');
  try {
    const endpointPromise = new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.timeout = 10000;
      xhr.onload = () => resolve(xhr.status);
      xhr.onerror = () => reject(new Error('XHR error'));
      xhr.ontimeout = () => reject(new Error('XHR timeout'));
      // Use the proper REST endpoint with headers
      xhr.open('GET', `${supabaseUrl}/rest/v1/`);
      xhr.setRequestHeader('apikey', supabaseAnonKey);
      xhr.setRequestHeader('Authorization', `Bearer ${supabaseAnonKey}`);
      xhr.send();
    });
    
    const status = await endpointPromise;
    console.log('Supabase REST endpoint: OK (status:', status, ')');
  } catch (error) {
    console.error('Supabase REST endpoint test failed:', error);
    console.log('This means the Supabase API is not responding');
    return false;
  }
  
  // Test 3.5: Test Supabase client directly (bypasses CORS)
  console.log('3.5. Testing Supabase client directly...');
  try {
    // Use a fresh client to bypass any corrupted state
    const freshClient = createFreshClient();
    const clientPromise = freshClient.auth.getSession();
    const timeoutPromise = new Promise<never>((_, reject) => 
      setTimeout(() => reject(new Error('Client timeout after 5 seconds')), 5000)
    );
    
    const result = await Promise.race([clientPromise, timeoutPromise]);
    console.log('Supabase client test: OK');
  } catch (error) {
    console.error('Supabase client test failed:', error);
    console.log('This means the Supabase client cannot connect');
    
    // Test 3.6: Validate credentials with a simple query
    console.log('3.6. Testing credentials with simple query...');
    try {
      const freshClient = createFreshClient();
      const queryPromise = freshClient.from('profiles').select('count').limit(1);
      const timeoutPromise = new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error('Query timeout after 5 seconds')), 5000)
      );
      
      const queryResult = await Promise.race([queryPromise, timeoutPromise]);
      console.log('Credentials test: OK - Query successful');
      return true;
    } catch (queryError) {
      console.error('Credentials test failed:', queryError);
      console.log('This means your Supabase credentials are invalid or expired');
      return false;
    }
  }
  
  // Test 4: Basic Supabase connection
  console.log('4. Testing basic Supabase connection...');
  try {
    const connectionPromise = supabase.auth.getSession();
    const timeoutPromise = new Promise<never>((_, reject) => 
      setTimeout(() => reject(new Error('Connection timeout after 10 seconds')), 10000)
    );
    
    const result = await Promise.race([connectionPromise, timeoutPromise]);
    const { data: { session }, error: sessionError } = result;
    
    console.log('Session:', session ? 'Valid' : 'No session');
    console.log('Session error:', sessionError);
  } catch (error) {
    console.error('Connection test failed:', error);
    console.log('Main client is still corrupted. Attempting complete reset...');
    
    // Try to reset the client completely
    try {
      resetSupabaseClient();
      return false;
    } catch (resetError) {
      console.error('Reset failed:', resetError);
      return false;
    }
  }

  // Test 5: Simple query
  console.log('5. Testing simple query...');
  try {
    const queryPromise = supabase.from('profiles').select('count').limit(1);
    const timeoutPromise = new Promise<never>((_, reject) => 
      setTimeout(() => reject(new Error('Query timeout after 10 seconds')), 10000)
    );
    
    const result = await Promise.race([queryPromise, timeoutPromise]);
    const { data, error } = result;
    
    console.log('Query result:', data);
    console.log('Query error:', error);
  } catch (error) {
    console.error('Query test failed:', error);
    return false;
  }
  
  console.log('=== TEST COMPLETED ===');
  return true;
};

// Simple database test function
export const testDatabase = async () => {
  console.log('Testing database connection...');
  await testDatabaseConnection();
};

// Enhanced error handling for auth
export const signInWithEmail = async (email: string, password: string) => {
  try {
    console.log('Attempting to sign in with email:', email);
    
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.error('Authentication error:', error);
      
      // Provide more specific error messages
      if (error.message.includes('Invalid login credentials')) {
        throw new Error('Invalid email or password. Please check your credentials and try again.');
      } else if (error.message.includes('Email not confirmed')) {
        throw new Error('Please verify your email address before signing in.');
      } else {
        throw new Error(error.message || 'Authentication failed. Please try again.');
      }
    }

    console.log('Sign in successful:', data?.user?.id);
    return data;
  } catch (error: any) {
    console.error('Sign in error:', error);
    throw error;
  }
};

export const signOut = async () => {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  } catch (error: any) {
    console.error('Sign out error:', error);
    throw new Error(error.message || 'Failed to sign out');
  }
};

export async function updateUserProfile(
  userId: string,
  updates: {
    username?: string;
    photo_url?: string | null;
    role?: UserRole;
  }
) {
  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateUserPassword(newPassword: string) {
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) throw error;
  return data;
}

async function assignStudentToClass(userId: string, grade: number, section: string) {
  try {
    // Get the class ID for 7C
    const { data: classData, error: classError } = await supabase
      .from('classes')
      .select('id')
      .eq('grade', grade)
      .eq('section', section)
      .single();

    if (classError || !classData) {
      console.error('Error finding class:', classError);
      return;
    }

    // Check if assignment already exists
    const { data: existingAssignment } = await supabase
      .from('class_assignments')
      .select('id')
      .eq('user_id', userId)
      .eq('class_id', classData.id)
      .single();

    if (!existingAssignment) {
      // Create class assignment
      const { error: assignmentError } = await supabase
        .from('class_assignments')
        .insert([
          {
            user_id: userId,
            class_id: classData.id,
          },
        ]);

      if (assignmentError) {
        console.error('Error creating class assignment:', assignmentError);
      }
    }
  } catch (error) {
    console.error('Error in assignStudentToClass:', error);
  }
}

export async function clearAllSessions() {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  } catch (error: any) {
    console.error('Clear sessions error:', error);
    throw new Error(error.message || 'Failed to clear sessions');
  }
}

async function createAdminProfile(email: string, username: string, role: UserRole) {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .insert([
        {
          email,
          username,
          role,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ])
      .select()
      .single();

    if (error) throw error;
    return data;
  } catch (error: any) {
    console.error('Create admin profile error:', error);
    throw error;
  }
}

export async function initializeDefaultAdmin() {
  try {
    // Check if admin already exists
    const { data: existingAdmin } = await supabase
      .from('profiles')
      .select('*')
      .eq('email', 'admin@lgs.edu.pk')
      .single();

    if (existingAdmin) {
      console.log('Admin already exists');
      return existingAdmin;
    }

    // Create default admin
    const adminProfile = await createAdminProfile('admin@lgs.edu.pk', 'admin', 'ultra_admin');
    console.log('Default admin created:', adminProfile);
    return adminProfile;
  } catch (error: any) {
    console.error('Initialize default admin error:', error);
    throw error;
  }
}