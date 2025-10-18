import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useSession } from '../contexts/SessionContext';

export function AutoRefresh() {
  const { user } = useSession();
  const location = useLocation();
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastPathRef = useRef<string>('');

  useEffect(() => {
    // Don't auto-refresh if user is not authenticated or on login page
    if (!user || location.pathname === '/login') {
      return;
    }

    // Store the current path for after refresh
    if (location.pathname !== lastPathRef.current) {
      lastPathRef.current = location.pathname;
      sessionStorage.setItem('autoRefreshReturnPath', location.pathname);
    }

    // Set up auto-refresh every 4 minutes (240,000 ms)
    intervalRef.current = setInterval(() => {
      console.log('Auto-refreshing page...');
      window.location.reload();
    }, 240000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [user, location.pathname]);

  // Handle return to previous page after refresh
  useEffect(() => {
    if (user && location.pathname === '/') {
      const returnPath = sessionStorage.getItem('autoRefreshReturnPath');
      if (returnPath && returnPath !== '/' && returnPath !== location.pathname) {
        console.log('Redirecting to previous page after auto-refresh:', returnPath);
        window.location.href = returnPath;
      }
    }
  }, [user, location.pathname]);

  return null; // This component doesn't render anything
}
