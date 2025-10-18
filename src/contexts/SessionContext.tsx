import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { supabase } from '../lib/supabase';
import type { Profile } from '../types';

interface SessionContextType {
  session: any;
  user: Profile | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
}

const SessionContext = createContext<SessionContextType>({ 
  session: null, 
  user: null, 
  loading: true,
  refreshUser: async () => {}
});

export const useSession = () => useContext(SessionContext);

export const SessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<any>(null);
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Use refs to track state and prevent duplicate processing
  const lastProcessedUserId = useRef<string | null>(null);
  const lastProcessedEvent = useRef<string | null>(null);
  const isProcessing = useRef(false);
  const isInitialized = useRef(false);
  const authSubscription = useRef<any>(null);

  const loadUserProfile = async (userId: string) => {
    // Prevent duplicate profile loading
    if (lastProcessedUserId.current === userId && isProcessing.current) {
      console.log('SessionProvider: Skipping duplicate profile load for user:', userId);
      return;
    }
    
    isProcessing.current = true;
    lastProcessedUserId.current = userId;
    
    try {
      console.log('SessionProvider: Loading profile for user:', userId);
      
      // First check if session is still valid
      const { data: { session: currentSession }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !currentSession) {
        console.error('SessionProvider: Session is invalid', sessionError);
        setUser(null);
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
      
      if (profileError) {
        console.log('SessionProvider: No profile found, user needs approval', profileError);
        // Don't create a profile here - let the database trigger handle it
        // Just set a basic user object to show pending status
        const pendingUser: Profile = {
          id: userId,
          username: currentSession?.user?.email?.split('@')[0] || 'User',
          role: 'pending',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        setUser(pendingUser);
      } else {
        console.log('SessionProvider: Found existing profile', profile);
        setUser(profile as Profile);
      }
    } catch (error) {
      console.error('SessionProvider: Error loading profile:', error);
      // Set pending user status
      const pendingUser: Profile = {
        id: userId,
        username: session?.user?.email?.split('@')[0] || 'User',
        role: 'pending',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      setUser(pendingUser);
    } finally {
      isProcessing.current = false;
    }
  };

  const refreshUser = async () => {
    if (session?.user) {
      console.log('SessionProvider: Refreshing user profile...');
      await loadUserProfile(session.user.id);
    }
  };

  useEffect(() => {
    let mounted = true;
    let timeoutId: NodeJS.Timeout;

    const loadSession = async () => {
      try {
        console.log('SessionProvider: Loading initial session...');
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (!mounted) return;
        
        if (error) {
          console.error('SessionProvider: Error getting session:', error);
          setLoading(false);
          return;
        }

        setSession(session);
        
        if (session?.user) {
          console.log('SessionProvider: initial session user', session.user);
          await loadUserProfile(session.user.id);
          
          // Mark as initialized and disable auth state changes
          isInitialized.current = true;
          console.log('SessionProvider: Initial authentication complete, disabling auth state changes');
          
          // Unsubscribe from auth state changes to prevent further disruptions
          if (authSubscription.current) {
            authSubscription.current.unsubscribe();
            authSubscription.current = null;
          }
        } else {
          setUser(null);
        }
        
        setLoading(false);
      } catch (error) {
        console.error('SessionProvider: Error in loadSession:', error);
        if (mounted) {
          setLoading(false);
        }
      }
    };

    // Set a timeout to prevent infinite loading
    timeoutId = setTimeout(() => {
      if (mounted && loading) {
        console.log('SessionProvider: Loading timeout reached, setting loading to false');
        setLoading(false);
      }
    }, 4000);

    loadSession();

    // Only listen for auth state changes if not already initialized
    if (!isInitialized.current) {
      console.log('SessionProvider: Setting up auth state change listener');
      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (!mounted || isInitialized.current) {
          console.log('SessionProvider: Ignoring auth state change - already initialized or unmounted');
          return;
        }
        
        console.log('SessionProvider: auth state change', event, session);
        
        // Create a unique event identifier
        const eventId = `${event}-${session?.user?.id || 'no-user'}`;
        
        // Prevent processing duplicate events
        if (lastProcessedEvent.current === eventId) {
          console.log('SessionProvider: Ignoring duplicate event:', eventId);
          return;
        }
        
        lastProcessedEvent.current = eventId;
        
        // Only handle sign in/out events, ignore others
        if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
          console.log('SessionProvider: Processing auth event:', event);
          setSession(session);
          
          if (session?.user) {
            console.log('SessionProvider: auth state change user', session.user);
            await loadUserProfile(session.user.id);
            
            // Mark as initialized and disable further auth state changes
            isInitialized.current = true;
            console.log('SessionProvider: Authentication complete, disabling auth state changes');
            
            // Unsubscribe from auth state changes
            if (subscription) {
              subscription.unsubscribe();
            }
          } else {
            setUser(null);
          }
          
          setLoading(false);
        } else {
          console.log('SessionProvider: Ignoring non-sign in/out event:', event);
        }
      });
      
      // Store the subscription for cleanup
      authSubscription.current = subscription;
    }

    return () => {
      mounted = false;
      clearTimeout(timeoutId);
      if (authSubscription.current && typeof authSubscription.current.unsubscribe === 'function') {
        authSubscription.current.unsubscribe();
      }
    };
  }, []);

  return (
    <SessionContext.Provider value={{ session, user, loading, refreshUser }}>
      {children}
    </SessionContext.Provider>
  );
}; 