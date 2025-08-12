import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types/supabase';
import type { UserRole } from '../types';

const supabaseUrl = 'https://hovpbitodsfarvojjvqh.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvdnBiaXRvZHNmYXJ2b2pqdnFoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Mzc3MzcwMTgsImV4cCI6MjA1MzMxMzAxOH0.La3MbLvfG42MzxJq610pMcQfjsmPgSg2IL4Ws86tB9o';

// Validate environment variables
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

// Create Supabase client with basic configuration
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);

// Utility function to check if error is "not found"
export const isNotFoundError = (error: any) => {
  return error?.code === 'PGRST116';
};

// Test database connection and show detailed error
export const testDatabaseConnection = async () => {
  console.log('=== DATABASE CONNECTION TEST ===');
  
  // Test 0: Check Supabase configuration
  console.log('0. Checking Supabase configuration...');
  console.log('Supabase URL:', supabaseUrl);
  console.log('Supabase Anon Key length:', supabaseAnonKey ? supabaseAnonKey.length : 'MISSING');
  console.log('Supabase client created:', !!supabase);
  
  // Check environment variables
  console.log('Environment VITE_SUPABASE_URL:', import.meta.env.VITE_SUPABASE_URL);
  console.log('Environment VITE_SUPABASE_ANON_KEY length:', import.meta.env.VITE_SUPABASE_ANON_KEY ? import.meta.env.VITE_SUPABASE_ANON_KEY.length : 'MISSING');
  
  if (!supabaseUrl || !supabaseAnonKey) {
    console.error('ERROR: Missing Supabase configuration');
    return false;
  }
  
  // Test 1: Network connectivity
  console.log('1. Testing network connectivity...');
  try {
    const networkPromise = fetch('https://httpbin.org/get', { 
      method: 'GET',
      mode: 'cors'
    });
    const timeoutPromise = new Promise<never>((_, reject) => 
      setTimeout(() => reject(new Error('Network timeout after 5 seconds')), 5000)
    );
    
    const response = await Promise.race([networkPromise, timeoutPromise]);
    console.log('Network connectivity: OK');
  } catch (error) {
    console.error('Network connectivity failed:', error);
    return false;
  }
  
  // Test 2: Test Supabase endpoint reachability
  console.log('2. Testing Supabase endpoint reachability...');
  try {
    const endpointPromise = fetch(`${supabaseUrl}/rest/v1/`, { 
      method: 'GET',
      headers: {
        'apikey': supabaseAnonKey,
        'Authorization': `Bearer ${supabaseAnonKey}`
      }
    });
    const timeoutPromise = new Promise<never>((_, reject) => 
      setTimeout(() => reject(new Error('Endpoint timeout after 10 seconds')), 10000)
    );
    
    const response = await Promise.race([endpointPromise, timeoutPromise]);
    console.log('Supabase endpoint reachable:', response.status);
  } catch (error) {
    console.error('Supabase endpoint test failed:', error);
    return false;
  }
  
  // Test 3: Basic connection with timeout
  console.log('3. Testing basic connection...');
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
    return false;
  }

  // Test 4: Simple query with timeout
  console.log('4. Testing simple query...');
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

  // Test 5: Check if tables exist with timeout
  console.log('5. Testing table access...');
  const tables = ['profiles', 'announcements', 'subjects', 'discussions', 'due_works'];
  for (const table of tables) {
    try {
      const queryPromise = supabase.from(table).select('count').limit(1);
      const timeoutPromise = new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error(`${table} query timeout after 10 seconds`)), 10000)
      );
      
      const result = await Promise.race([queryPromise, timeoutPromise]);
      const { error: tableError } = result;
      
      console.log(`${table}: ${tableError ? 'ERROR - ' + tableError.message : 'OK'}`);
    } catch (e) {
      console.log(`${table}: ERROR - ${e}`);
    }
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