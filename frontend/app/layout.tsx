import type { Metadata } from 'next';
import './globals.css';
import NewRelicBrowserSnippet from '@/components/NewRelicBrowserSnippet';

export const metadata: Metadata = {
  title: 'chrispycodes-sandbox | Observability Monorepo',
  description: 'Fullstack polyglot microservices observability sandbox with New Relic APM and Browser RUM',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <NewRelicBrowserSnippet />
      </head>
      <body className="bg-slate-950 text-slate-100 antialiased min-h-screen selection:bg-emerald-500/30 selection:text-emerald-300">
        {children}
      </body>
    </html>
  );
}
