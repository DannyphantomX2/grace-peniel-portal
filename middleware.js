import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';

const PUBLIC = ['/login', '/forgot-password', '/reset-password'];

export async function middleware(request) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;
  const go = (to) => NextResponse.redirect(new URL(to, request.url));

  if (!user) return PUBLIC.includes(path) ? response : go('/login');

  const { data: p } = await supabase.from('profiles').select('role, must_change_password').eq('id', user.id).single();
  if (!p) return path === '/login' ? response : go('/login');

  const home = p.role === 'parent' ? '/parent' : '/admin';
  if (p.must_change_password && path !== '/change-password') return go('/change-password');
  if (!p.must_change_password && (path === '/' || PUBLIC.includes(path))) return go(home);
  if (path.startsWith('/admin') && p.role === 'parent') return go(home);
  if (p.role === 'teacher' && ['/admin/teachers', '/admin/fees'].some((x) => path.startsWith(x))) return go('/admin');
  if (path.startsWith('/parent') && p.role !== 'parent') return go(home);
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico)$).*)'],
};
