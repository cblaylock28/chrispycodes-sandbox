'use client';

import React, { useState, useEffect } from 'react';
import AuthPanel from '@/components/AuthPanel';
import CheckoutPanel from '@/components/CheckoutPanel';
import TelemetryViewer from '@/components/TelemetryViewer';
import { User } from '@/lib/types';
import { authApi, checkoutApi } from '@/lib/api-client';
import { Layers, Terminal } from 'lucide-react';

export default function HomePage() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authHealth, setAuthHealth] = useState<any>(null);
  const [checkoutHealth, setCheckoutHealth] = useState<any>(null);

  useEffect(() => {
    authApi.getHealth().then(setAuthHealth).catch(() => setAuthHealth({ status: 'offline' }));
    checkoutApi.getHealth().then(setCheckoutHealth).catch(() => setCheckoutHealth({ status: 'offline' }));
  }, []);

  const handleLoginSuccess = (newToken: string, newUser: User) => {
    setToken(newToken);
    setUser(newUser);
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
  };

  return (
    <main className="min-h-screen p-6 md:p-10 max-w-7xl mx-auto space-y-8">
      {/* Top Header */}
      <header className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-gradient-to-tr from-emerald-500 to-cyan-500 text-slate-950 font-bold shadow-lg shadow-emerald-500/20">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white flex items-center gap-2">
                chrispycodes-sandbox
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-normal">
                  v1.0.0
                </span>
              </h1>
              <p className="text-sm text-slate-400">
                Polyglot microservices observability sandbox for New Relic APM, Browser RUM, and Distributed Tracing
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <div className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs">
            <span className={`w-2 h-2 rounded-full ${authHealth?.status === 'healthy' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
            <span className="text-slate-300">Auth Service:</span>
            <span className="font-mono text-emerald-400 font-semibold">:3001</span>
          </div>

          <div className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs">
            <span className={`w-2 h-2 rounded-full ${checkoutHealth?.status === 'healthy' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
            <span className="text-slate-300">Checkout Service:</span>
            <span className="font-mono text-amber-400 font-semibold">:8001</span>
          </div>
        </div>
      </header>

      {/* Main Grid: Interactive Services */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <AuthPanel
          token={token}
          user={user}
          onLoginSuccess={handleLoginSuccess}
          onLogout={handleLogout}
        />
        <CheckoutPanel
          token={token}
          user={user}
        />
      </div>

      {/* Telemetry Inspector */}
      <TelemetryViewer />

      {/* Observability Guide Card */}
      <footer className="p-6 rounded-2xl bg-slate-900/50 border border-slate-800 text-xs text-slate-400 space-y-3">
        <div className="flex items-center space-x-2 font-semibold text-slate-200">
          <Terminal className="w-4 h-4 text-emerald-400" />
          <span>Observability Architecture Notes</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-slate-400">
          <div className="space-y-1">
            <span className="font-semibold text-slate-300">1. Browser Agent (RUM):</span>
            <p>Configured in <code className="text-emerald-400">NewRelicBrowserSnippet.tsx</code>. Measures Core Web Vitals, page interaction timings, and client errors.</p>
          </div>
          <div className="space-y-1">
            <span className="font-semibold text-slate-300">2. Node.js Express APM:</span>
            <p>Runs <code className="text-emerald-400">newrelic</code> at line 1 and binds Apollo GraphQL resolver timings via <code className="text-emerald-400">@newrelic/apollo-server-plugin</code>.</p>
          </div>
          <div className="space-y-1">
            <span className="font-semibold text-slate-300">3. Python FastAPI APM:</span>
            <p>Configured via <code className="text-emerald-400">newrelic.ini</code>. Emits custom NRQL business events like <code className="text-amber-400">OrderPlaced</code>.</p>
          </div>
        </div>
      </footer>
    </main>
  );
}
