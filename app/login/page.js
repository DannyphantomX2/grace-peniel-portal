'use client';
import { useState } from 'react';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase-browser';

const HeroScene = dynamic(() => import('./hero-scene'), { ssr: false });

export default function Login() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    const f = new FormData(e.currentTarget);
    const { error } = await supabaseBrowser().auth.signInWithPassword({
      email: f.get('email'), password: f.get('password'),
    });
    if (error) { setError('Email or password is wrong. Check both and try again.'); setBusy(false); return; }
    router.refresh();
    router.push('/');
  }

  return (
    <div className="stage">
      <header className="copy">
        <div className="brand">
          <Image src="/logo.png" alt="Grace Peniel College logo" width={64} height={64} priority />
          <div>
            <span className="brand-name">GRACE PENIEL COLLEGE</span>
            <span className="brand-tag">Learn, Dream and Succeed</span>
          </div>
        </div>
        <h1>Your child's progress, <em>in one place.</em></h1>
        <p className="muted">Results, fees and messages from the school, private to every family.</p>
      </header>

      <section className="panel">
        <div className="login">
          <h2 style={{ marginTop: 0 }}>Sign in</h2>
          <p className="muted">Parents and school admin only.</p>
          <form onSubmit={onSubmit}>
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" autoComplete="username" required />
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required />
            {error && <p className="error" role="alert">{error}</p>}
            <p><button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button></p>
          </form>
        </div>
      </section>

      <div className="scene" aria-hidden="true"><HeroScene /></div>
    </div>
  );
}
