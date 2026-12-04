'use client';

import { useState } from 'react';

export function StopActingButton() {
  const [busy, setBusy] = useState(false);
  async function stop() {
    setBusy(true);
    try {
      await fetch('/api/admin/act-as', { method: 'DELETE' });
    } finally {
      window.location.assign('/admin');
    }
  }
  return (
    <button
      type="button"
      onClick={() => void stop()}
      disabled={busy}
      style={{
        background: '#fff',
        color: '#5C1A14',
        border: 0,
        borderRadius: 6,
        padding: '6px 12px',
        fontWeight: 700,
        fontSize: 14,
        cursor: 'pointer',
      }}
    >
      {busy ? 'Stopping...' : 'Stop and go back to admin'}
    </button>
  );
}
