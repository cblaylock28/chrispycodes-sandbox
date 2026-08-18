import { Order, OrderItem, TraceRecord, User, ServiceHealth } from './types';

const AUTH_SERVICE_URL = process.env.NEXT_PUBLIC_AUTH_SERVICE_URL || 'http://localhost:3001';
const CHECKOUT_SERVICE_URL = process.env.NEXT_PUBLIC_CHECKOUT_SERVICE_URL || 'http://localhost:8001';

type TraceListener = (trace: TraceRecord) => void;
const traceListeners: TraceListener[] = [];

export function subscribeToTraces(listener: TraceListener): () => void {
  traceListeners.push(listener);
  return () => {
    const idx = traceListeners.indexOf(listener);
    if (idx !== -1) traceListeners.splice(idx, 1);
  };
}

function notifyTrace(record: TraceRecord) {
  traceListeners.forEach((fn) => fn(record));
}

// Generate W3C standard traceparent header: 00-{traceId}-{spanId}-01
function generateTraceParent(): { traceparent: string; traceId: string; spanId: string } {
  const randomHex = (len: number) => {
    const bytes = new Uint8Array(len / 2);
    if (typeof window !== 'undefined' && window.crypto) {
      window.crypto.getRandomValues(bytes);
      return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    return Math.random().toString(16).substring(2).padEnd(len, '0').slice(0, len);
  };

  const traceId = randomHex(32);
  const spanId = randomHex(16);
  const traceparent = `00-${traceId}-${spanId}-01`;
  return { traceparent, traceId, spanId };
}

async function fetchWithTracing<T>(
  url: string,
  options: RequestInit = {},
  service: 'auth-service' | 'checkout-service'
): Promise<T> {
  const { traceparent, traceId, spanId } = generateTraceParent();
  const startTime = performance.now();
  const headers = new Headers(options.headers || {});
  
  headers.set('traceparent', traceparent);
  headers.set('tracestate', `chrispycodes=frontend-${spanId}`);
  headers.set('Content-Type', 'application/json');

  let status = 0;
  let errorMessage: string | undefined;
  let result: any = null;

  try {
    const response = await fetch(url, { ...options, headers });
    status = response.status;
    
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      result = await response.json();
    } else {
      result = await response.text();
    }

    if (!response.ok) {
      errorMessage = typeof result === 'object' && result?.message ? result.message : `HTTP ${status}`;
      throw new Error(errorMessage);
    }
    return result as T;
  } catch (err: any) {
    if (!status) status = 0;
    errorMessage = err.message || 'Network Request Failed';
    throw err;
  } finally {
    const durationMs = Math.round(performance.now() - startTime);
    const endpoint = url.replace(AUTH_SERVICE_URL, '').replace(CHECKOUT_SERVICE_URL, '');
    
    notifyTrace({
      id: `trc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toLocaleTimeString(),
      service,
      method: options.method || 'GET',
      endpoint,
      traceparent,
      traceId,
      spanId,
      status,
      durationMs,
      payloadSummary: options.body ? String(options.body).slice(0, 100) : undefined,
      error: errorMessage
    });
  }
}

export const authApi = {
  async login(email: string, password: string): Promise<{ token: string; sessionId: string; user: User }> {
    return fetchWithTracing(
      `${AUTH_SERVICE_URL}/api/auth/login`,
      { method: 'POST', body: JSON.stringify({ email, password }) },
      'auth-service'
    );
  },

  async getSession(token: string): Promise<{ authenticated: boolean; sessionId: string; user: User }> {
    return fetchWithTracing(
      `${AUTH_SERVICE_URL}/api/auth/session`,
      { method: 'GET', headers: { Authorization: `Bearer ${token}` } },
      'auth-service'
    );
  },

  async logout(token: string): Promise<{ success: boolean; message: string }> {
    return fetchWithTracing(
      `${AUTH_SERVICE_URL}/api/auth/logout`,
      { method: 'POST', headers: { Authorization: `Bearer ${token}` } },
      'auth-service'
    );
  },

  async getHealth(): Promise<ServiceHealth> {
    return fetchWithTracing(`${AUTH_SERVICE_URL}/health`, { method: 'GET' }, 'auth-service');
  }
};

export const checkoutApi = {
  async createOrder(payload: {
    user_id: string;
    customer_email: string;
    items: OrderItem[];
    payment_method?: string;
    simulate_delay_ms?: number;
  }, token?: string | null): Promise<Order> {
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    return fetchWithTracing(
      `${CHECKOUT_SERVICE_URL}/api/checkout/orders`,
      { method: 'POST', headers, body: JSON.stringify(payload) },
      'checkout-service'
    );
  },

  async getOrders(): Promise<{ total_orders: number; orders: Order[] }> {
    return fetchWithTracing(`${CHECKOUT_SERVICE_URL}/api/checkout/orders`, { method: 'GET' }, 'checkout-service');
  },

  async simulateError(errorType = 'PaymentGatewayTimeout', message = 'Simulated connection timeout'): Promise<any> {
    return fetchWithTracing(
      `${CHECKOUT_SERVICE_URL}/api/checkout/simulate-error`,
      { method: 'POST', body: JSON.stringify({ error_type: errorType, message }) },
      'checkout-service'
    );
  },

  async getHealth(): Promise<ServiceHealth> {
    return fetchWithTracing(`${CHECKOUT_SERVICE_URL}/health`, { method: 'GET' }, 'checkout-service');
  }
};
