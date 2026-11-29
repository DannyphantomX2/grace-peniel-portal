import SiteHeader from "@/components/site-header";
import NotificationCenter from "@/components/notification-center";
import { Inter, Playfair_Display, Space_Grotesk } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const display = Playfair_Display({ subsets: ['latin'], variable: '--font-display', weight: ['500', '700'], style: ['normal', 'italic'] });
const grotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-grotesk' });

export const metadata = { title: 'Grace Peniel College Portal' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${display.variable} ${grotesk.variable}`}><SiteHeader />{children}<NotificationCenter /></body>
    </html>
  );
}
