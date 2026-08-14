import React from 'react';

export default function Loading() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
      <div style={{ fontSize: '1.125rem', color: '#64748b' }}>Loading…</div>
    </div>
  );
}
