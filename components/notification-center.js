'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase-browser';

const HIDDEN_ON = ['/login', '/change-password'];
const when = (d) => new Date(d).toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export default function NotificationCenter() {
  const path = usePathname();
  const router = useRouter();
  const sbRef = useRef(null);
  const [uid, setUid] = useState(null);
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState(null);

  // follow sign-in and sign-out
  useEffect(() => {
    const sb = (sbRef.current = supabaseBrowser());
    const { data } = sb.auth.onAuthStateChange((_event, session) => setUid(session?.user?.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  // load, listen live, and re-check every minute as a backup
  useEffect(() => {
    if (!uid) { setItems([]); return; }
    const sb = sbRef.current;
    const load = async () => {
      const { data } = await sb.from('notifications').select('id, title, body, link, read_at, created_at').order('created_at', { ascending: false }).limit(20);
      if (data) setItems(data);
    };
    load();
    const channel = sb.channel(`notifications-${uid}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${uid}` }, (payload) => {
        setItems((old) => [payload.new, ...old.filter((n) => n.id !== payload.new.id)].slice(0, 20));
        setToast(payload.new);
        router.refresh(); // so lists on the current page update too
      })
      .subscribe();
    const timer = setInterval(load, 60000);
    window.addEventListener('focus', load);
    return () => { sb.removeChannel(channel); clearInterval(timer); window.removeEventListener('focus', load); };
  }, [uid, router]);

  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 7000); return () => clearTimeout(t); }, [toast]);
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!uid || HIDDEN_ON.includes(path)) return null;

  const unread = items.filter((n) => !n.read_at).length;
  const markRead = async (ids) => {
    const stamp = new Date().toISOString();
    setItems((old) => old.map((n) => (ids.includes(n.id) ? { ...n, read_at: n.read_at ?? stamp } : n)));
    await sbRef.current.from('notifications').update({ read_at: stamp }).in('id', ids);
  };
  const go = (n) => { markRead([n.id]); setOpen(false); setToast(null); if (n.link) router.push(n.link); };

  return (
    <>
      {toast && (
        <div className="nc-toast" role="status" aria-live="polite">
          <button type="button" className="nc-toast-body" onClick={() => go(toast)}>
            <strong>{toast.title}</strong>
            {toast.body && <span>{toast.body}</span>}
          </button>
          <button type="button" className="nc-close" aria-label="Dismiss" onClick={() => setToast(null)}>×</button>
        </div>
      )}

      {open && (
        <div className="nc-panel" role="dialog" aria-label="Notifications">
          <div className="row">
            <strong>Notifications</strong>
            {unread > 0 && <button type="button" className="nc-link" onClick={() => markRead(items.filter((n) => !n.read_at).map((n) => n.id))}>Mark all read</button>}
          </div>
          {!items.length && <p className="muted">Nothing yet. You will see updates here.</p>}
          {items.map((n) => (
            <button type="button" key={n.id} className={`nc-item ${n.read_at ? '' : 'unread'}`} onClick={() => go(n)}>
              <strong>{n.title}</strong>
              {n.body && <span>{n.body}</span>}
              <small>{when(n.created_at)}</small>
            </button>
          ))}
        </div>
      )}

      <button type="button" className="nc-fab" aria-label={`Notifications, ${unread} unread`} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        {unread > 0 && <span className="nc-badge">{unread > 9 ? '9+' : unread}</span>}
      </button>
    </>
  );
}
