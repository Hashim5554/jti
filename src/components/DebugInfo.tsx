import React, { useEffect, useRef } from 'react';
import { useSession } from '../contexts/SessionContext';

export function DebugInfo() {
  const { user, loading } = useSession();
  const renderCount = useRef(0);
  const lastRenderTime = useRef(Date.now());

  useEffect(() => {
    renderCount.current += 1;
    const now = Date.now();
    const timeSinceLastRender = now - lastRenderTime.current;
    lastRenderTime.current = now;

    console.log(`🔍 DebugInfo render #${renderCount.current} at ${new Date().toISOString()}`);
    console.log(`   Time since last render: ${timeSinceLastRender}ms`);
    console.log(`   User:`, user);
    console.log(`   Loading:`, loading);
    
    // Warn if renders are happening too frequently
    if (timeSinceLastRender < 100 && renderCount.current > 10) {
      console.warn(`⚠️  POSSIBLE INFINITE LOOP: Render #${renderCount.current} happened ${timeSinceLastRender}ms after previous render`);
    }
  });

  // Only show in development
  if (process.env.NODE_ENV !== 'development') {
    return null;
  }

  return (
    <div style={{
      position: 'fixed',
      top: '10px',
      right: '10px',
      background: 'rgba(0,0,0,0.8)',
      color: 'white',
      padding: '10px',
      borderRadius: '5px',
      fontSize: '12px',
      zIndex: 9999,
      fontFamily: 'monospace'
    }}>
      <div>Renders: {renderCount.current}</div>
      <div>Loading: {loading ? 'Yes' : 'No'}</div>
      <div>User: {user ? user.username : 'None'}</div>
      <div>Role: {user ? user.role : 'None'}</div>
    </div>
  );
}
