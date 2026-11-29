'use client';
import Image from 'next/image';
import { usePathname } from 'next/navigation';

const HIDDEN_ON = ['/login', '/change-password', '/story'];

export default function SiteHeader() {
  const path = usePathname();
  if (HIDDEN_ON.includes(path)) return null;
  return (
    <header className="site-header">
      <a href="/" className="site-brand">
        <Image src="/logo.png" alt="" width={36} height={36} />
        <span>Grace Peniel College</span>
      </a>
    </header>
  );
}
