'use client';

import React, { useState, useEffect } from 'react';
import { checkoutApi } from '@/lib/api-client';
import { Order, OrderItem, User } from '@/lib/types';
import { ShoppingCart, PackagePlus, Check, Clock, Flame, RefreshCw } from 'lucide-react';

interface CheckoutPanelProps {
  token: string | null;
  user: User | null;
}

const CATALOG_ITEMS: OrderItem[] = [
  { id: 'prod_apm_01', name: 'APM Standard Tier', price: 29.00, quantity: 1 },
  { id: 'prod_rum_02', name: 'Browser RUM Enterprise', price: 49.00, quantity: 1 },
  { id: 'prod_trace_03', name: 'Infinite Tracing Pipeline', price: 99.00, quantity: 1 },
];

export default function CheckoutPanel({ token, user }: CheckoutPanelProps) {
  const [selectedItems] = useState<OrderItem[]>(CATALOG_ITEMS);
  const [delayMs, setDelayMs] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [lastCreatedOrder, setLastCreatedOrder] = useState<Order | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [simulatedErrorSuccess, setSimulatedErrorSuccess] = useState<string | null>(null);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      const res = await checkoutApi.getOrders();
      setOrders(res.orders || []);
    } catch {
      // ignore
    }
  };

  const handlePlaceOrder = async () => {
    setLoading(true);
    setErrorMsg(null);
    setSimulatedErrorSuccess(null);
    try {
      const order = await checkoutApi.createOrder(
        {
          user_id: user ? user.id : 'usr_anonymous',
          customer_email: user ? user.email : 'shopper@chrispycodes.io',
          items: selectedItems,
          simulate_delay_ms: delayMs,
          payment_method: 'credit_card'
        },
        token
      );
      setLastCreatedOrder(order);
      setOrders((prev) => [order, ...prev.slice(0, 4)]);
    } catch (err: any) {
      setErrorMsg(err.message || 'Order submission failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSimulateError = async () => {
    setLoading(true);
    setErrorMsg(null);
    setSimulatedErrorSuccess(null);
    try {
      await checkoutApi.simulateError('PaymentGatewayTimeout', 'Simulated 500 error for New Relic Error Inbox');
    } catch (err: any) {
      setSimulatedErrorSuccess(`Captured error: ${err.message}. Check New Relic Error Inbox.`);
    } finally {
      setLoading(false);
    }
  };

  const subtotal = selectedItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const tax = Math.round(subtotal * 0.0825 * 100) / 100;
  const total = Math.round((subtotal + tax) * 100) / 100;

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-sm">
      <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-800">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <ShoppingCart className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">Checkout Service (Python FastAPI)</h2>
            <p className="text-xs text-slate-400">Port 8001 • New Relic Python Agent • Custom NRQL Events</p>
          </div>
        </div>
        <span className="px-2.5 py-1 text-xs font-mono rounded-full bg-slate-800 text-amber-400 border border-amber-500/30">
          OrderPlaced Event
        </span>
      </div>

      <div className="space-y-4">
        {/* Cart Item Selection */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-slate-400">Telemetry Sandbox Cart Items</label>
          <div className="space-y-1.5">
            {CATALOG_ITEMS.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-800/50 border border-slate-700/60 text-sm"
              >
                <div className="flex items-center space-x-2">
                  <PackagePlus className="w-4 h-4 text-amber-400" />
                  <span className="text-slate-200">{item.name}</span>
                </div>
                <span className="font-mono text-amber-300 font-semibold">${item.price.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Latency Injector */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-slate-400 flex items-center space-x-1.5">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              <span>Simulate Latency (Distributed Trace Waterfall)</span>
            </label>
            <span className="text-xs font-mono text-cyan-300">{delayMs} ms</span>
          </div>
          <input
            type="range"
            min={0}
            max={2000}
            step={100}
            value={delayMs}
            onChange={(e) => setDelayMs(parseInt(e.target.value, 10))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
        </div>

        {/* Order Totals Summary */}
        <div className="p-3.5 rounded-xl bg-slate-800/80 border border-slate-700/80 flex items-center justify-between text-sm">
          <span className="text-slate-400">Total (with 8.25% Tax):</span>
          <span className="text-lg font-bold text-amber-400 font-mono">${total.toFixed(2)} USD</span>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-400">
            {errorMsg}
          </div>
        )}

        {simulatedErrorSuccess && (
          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 font-mono">
            {simulatedErrorSuccess}
          </div>
        )}

        {lastCreatedOrder && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs space-y-1 text-emerald-300">
            <div className="flex items-center space-x-1.5 font-semibold text-emerald-400">
              <Check className="w-4 h-4" />
              <span>Order Created: {lastCreatedOrder.order_id}</span>
            </div>
            <div className="font-mono text-slate-300">
              Duration: {lastCreatedOrder.processing_time_ms}ms • Emitted &apos;OrderPlaced&apos; to New Relic
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex space-x-3 pt-1">
          <button
            onClick={handlePlaceOrder}
            disabled={loading}
            className="flex-1 flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-sm font-semibold transition shadow-lg shadow-amber-500/20 disabled:opacity-50 cursor-pointer"
          >
            {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ShoppingCart className="w-4 h-4" />}
            <span>Place Order & Emit Metric</span>
          </button>
          <button
            onClick={handleSimulateError}
            disabled={loading}
            className="flex items-center justify-center space-x-1.5 py-2.5 px-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
            title="Simulate Error Inbox Alert"
          >
            <Flame className="w-4 h-4 text-red-400" />
            <span>Simulate Error</span>
          </button>
        </div>
      </div>
    </div>
  );
}
