import { useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';

// Invisible watchdog that detects connectivity/session failures and does a light reload
export function ConnectionWatchdog() {
  const failureCountRef = useRef(0);
  const checkingRef = useRef(false);

  useEffect(() => {
    const RECENT_RELOAD_KEY = 'connection_watchdog_last_reload_at';
    const RELOAD_COOLDOWN_MS = 2 * 60 * 1000; // 2 minutes
    const CHECK_INTERVAL_MS = 45000; // 45s
    const REQUEST_TIMEOUT_MS = 4000; // 4s per probe

    const recentlyReloaded = () => {
      const last = sessionStorage.getItem(RECENT_RELOAD_KEY);
      if (!last) return false;
      const lastTs = Number(last);
      return !Number.isNaN(lastTs) && Date.now() - lastTs < RELOAD_COOLDOWN_MS;
    };

    const softReload = () => {
      try {
        sessionStorage.setItem(RECENT_RELOAD_KEY, String(Date.now()));
      } catch (_) {}
      // Light reload: preserve route and session storage
      window.location.reload();
    };

    const probe = async () => {
      if (checkingRef.current) return;
      checkingRef.current = true;
      try {
        // Race a tiny HEAD-like select against a timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
        const { error } = await supabase
          .from('profiles')
          .select('id', { head: true, count: 'exact' })
          .limit(1)
          .abortSignal(controller.signal);
        clearTimeout(timeoutId);

        if (error) {
          failureCountRef.current += 1;
        } else {
          failureCountRef.current = 0;
        }

        if (failureCountRef.current >= 2 && !recentlyReloaded()) {
          softReload();
        }
      } catch (_) {
        failureCountRef.current += 1;
        if (failureCountRef.current >= 2 && !recentlyReloaded()) {
          softReload();
        }
      } finally {
        checkingRef.current = false;
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        probe();
      }
    };

    const onOnline = () => {
      probe();
    };

    // Run initial probe shortly after mount
    const initialTimer = setTimeout(probe, 3000);
    const intervalId = setInterval(probe, CHECK_INTERVAL_MS);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', onOnline);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  return null;
}


