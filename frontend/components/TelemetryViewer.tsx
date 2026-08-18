'use client';

import React, { useState, useEffect } from 'react';
import { subscribeToTraces } from '@/lib/api-client';
import { TraceRecord } from '@/lib/types';
import { Activity, GitMerge, Radio } from 'lucide-react';

export default function TelemetryViewer() {
  const [traces, setTraces] = useState<TraceRecord[]>([]);

  useEffect(() => {
    const unsubscribe = subscribeToTraces((newTrace) => {
      setTraces((prev) => [newTrace, ...prev.slice(0, 19)]);
    });
    return () => unsubscribe();
  }, []);

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-sm">
      <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-800">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">Distributed Tracing & Telemetry Stream</h2>
            <p className="text-xs text-slate-400">Live W3C TraceContext headers & microservice spans</p>
          </div>
        </div>
        <div className="flex items-center space-x-2 text-xs font-mono text-cyan-400">
          <Radio className="w-3.5 h-3.5 animate-pulse text-cyan-400" />
          <span>{traces.length} Spans Captured</span>
        </div>
      </div>

      {traces.length === 0 ? (
        <div className="py-12 text-center text-slate-500 text-sm flex flex-col items-center space-y-2">
          <GitMerge className="w-8 h-8 opacity-40 text-slate-400" />
          <span>No HTTP transactions triggered yet.</span>
          <span className="text-xs text-slate-600">Interact with Auth or Checkout cards above to stream distributed trace records.</span>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
          {traces.map((trace) => {
            const isSuccess = trace.status >= 200 && trace.status < 400;
            return (
              <div
                key={trace.id}
                className="p-3.5 rounded-xl bg-slate-800/70 border border-slate-700/60 font-mono text-xs space-y-2 transition hover:bg-slate-800"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-2 py-0.5 rounded font-bold uppercase ${
                        isSuccess
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-red-500/20 text-red-400 border border-red-500/30'
                      }`}
                    >
                      {trace.method} {trace.status || 'ERR'}
                    </span>
                    <span className="text-slate-300 font-semibold">{trace.endpoint}</span>
                    <span className="text-slate-500 text-[10px]">({trace.service})</span>
                  </div>
                  <div className="flex items-center space-x-3 text-slate-400">
                    <span>{trace.durationMs}ms</span>
                    <span className="text-slate-500">{trace.timestamp}</span>
                  </div>
                </div>

                <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800/80 text-[11px] space-y-1 text-slate-400">
                  <div className="flex items-center space-x-2 text-cyan-300">
                    <span className="text-slate-500">traceparent:</span>
                    <span className="truncate">{trace.traceparent}</span>
                  </div>
                  <div className="flex space-x-4 text-[10px] text-slate-500">
                    <span>TraceId: {trace.traceId.slice(0, 12)}...</span>
                    <span>SpanId: {trace.spanId}</span>
                  </div>
                  {trace.error && (
                    <div className="text-red-400 font-semibold pt-1">
                      Error: {trace.error}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
