'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function ShortlistEditor({ slug, initialNote }: { slug: string; initialNote: string }) {
  const router = useRouter();
  const [note, setNote] = useState(initialNote);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  async function saveNote() {
    setStatus('saving');
    try {
      const res = await fetch('/api/shortlist', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, note }),
      });
      if (!res.ok) throw new Error('failed');
      setStatus('saved');
      router.refresh();
    } catch {
      setStatus('error');
    }
  }

  async function remove() {
    setStatus('saving');
    try {
      const res = await fetch(`/api/shortlist?slug=${encodeURIComponent(slug)}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('failed');
      router.refresh();
    } catch {
      setStatus('error');
    }
  }

  return (
    <div className="note-editor">
      <label>
        <span>ملاحظتك</span>
        <textarea
          value={note}
          maxLength={500}
          rows={2}
          placeholder="مثلًا: عايز أزور وادي الحيتان في الشتا"
          onChange={(event) => {
            setNote(event.target.value);
            setStatus('idle');
          }}
        />
      </label>
      <div className="note-editor-actions">
        <button type="button" className="btn btn--small" onClick={saveNote} disabled={status === 'saving'}>
          {status === 'saving' ? 'بيتحفظ…' : status === 'saved' ? 'اتحفظ ✓' : 'احفظ الملاحظة'}
        </button>
        <button type="button" className="link-btn link-btn--danger" onClick={remove} disabled={status === 'saving'}>
          شيل من القائمة
        </button>
        {status === 'error' && <span className="notice notice--error">حصلت مشكلة، جرّب تاني.</span>}
      </div>
    </div>
  );
}
