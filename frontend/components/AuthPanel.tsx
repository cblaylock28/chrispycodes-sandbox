'use client';

import React, { useState } from 'react';
import { authApi } from '@/lib/api-client';
import { User } from '@/lib/types';
import { KeyRound, LogIn, LogOut, CheckCircle2, ShieldCheck, RefreshCw } from 'lucide-react';

interface AuthPanelProps {
  token: string | null;
  user: User | null;
  onLoginSuccess: (token: string, user: User) => void;
  onLogout: () => void;
}

export default function AuthPanel({ token, user, onLoginSuccess, onLogout }: AuthPanelProps) {
  const [email, setEmail] = useState('admin@chrispycodes.io');
  const [password, setPassword] = useState('password123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionCheckStatus, setSessionCheckStatus] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await authApi.login(email, password);
      onLoginSuccess(res.token, res.user);
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    if (!token) return;
    setLoading(true);
    try {
      await authApi.logout(token);
    } catch (err) {
      console.warn('Logout warning:', err);
    } finally {
      onLogout();
      setSessionCheckStatus(null);
      setLoading(false);
    }
  };

  const handleVerifySession = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await authApi.getSession(token);
      setSessionCheckStatus(`Valid session: ${res.user?.name} (${res.user?.role})`);
    } catch (err: any) {
      setSessionCheckStatus(`Session invalid: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-sm">
      <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-800">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">Auth Service (Node.js Express)</h2>
            <p className="text-xs text-slate-400">Port 3001 • JWT & Redis Session Store • New Relic APM</p>
          </div>
        </div>
        <span className="px-2.5 py-1 text-xs font-mono rounded-full bg-slate-800 text-emerald-400 border border-emerald-500/30">
          @newrelic/apollo-plugin
        </span>
      </div>

      {user ? (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                <span className="text-sm font-medium">Active Authenticated Session</span>
              </div>
              <span className="text-xs uppercase tracking-wider font-semibold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                {user.role}
              </span>
            </div>
            <div className="text-sm text-slate-300">
              <span className="text-slate-500 font-mono">User ID:</span> {user.id} <br />
              <span className="text-slate-500 font-mono">Name:</span> {user.name} <br />
              <span className="text-slate-500 font-mono">Email:</span> {user.email}
            </div>
            {token && (
              <div className="pt-2 text-xs font-mono text-slate-500 truncate">
                Token: {token.substring(0, 32)}...
              </div>
            )}
          </div>

          {sessionCheckStatus && (
            <div className="p-3 text-xs rounded-lg bg-slate-800/80 border border-emerald-500/30 text-emerald-300 font-mono">
              {sessionCheckStatus}
            </div>
          )}

          <div className="flex space-x-3 pt-2">
            <button
              onClick={handleVerifySession}
              disabled={loading}
              className="flex-1 flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium transition border border-slate-700 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Verify Session</span>
            </button>
            <button
              onClick={handleLogout}
              disabled={loading}
              className="flex-1 flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 text-sm font-medium transition border border-red-500/30 disabled:opacity-50"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Demo User Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition"
              placeholder="admin@chrispycodes.io"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition"
              placeholder="••••••••"
            />
          </div>

          <div className="flex items-center space-x-2 text-xs text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Preset: admin@chrispycodes.io / password123</span>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-400">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-sm font-semibold transition shadow-lg shadow-emerald-500/20 disabled:opacity-50 cursor-pointer"
          >
            {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
            <span>Sign In & Generate Trace</span>
          </button>
        </form>
      )}
    </div>
  );
}
