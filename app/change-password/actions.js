'use server';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase-server';
import { supabaseAdmin } from '@/lib/supabase-admin';

export async function changePassword(_prev, formData) {
  const password = String(formData.get('password'));
  const confirm = String(formData.get('confirm'));
  if (password.length < 8) return { error: 'Use at least 8 characters.' };
  if (password !== confirm) return { error: 'The two passwords do not match.' };

  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/login');

  const { error } = await sb.auth.updateUser({ password });
  if (error) return { error: error.message };

  // parents cannot edit their own profile row, so the server clears the flag
  await supabaseAdmin().from('profiles').update({ must_change_password: false }).eq('id', user.id);
  redirect('/');
}
