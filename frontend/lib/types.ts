export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  loginAt?: string;
}

export interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  order_id: string;
  status: string;
  user_id: string;
  customer_email: string;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  total: number;
  currency: string;
  payment_method: string;
  created_at: string;
  processing_time_ms: number;
}

export interface TraceRecord {
  id: string;
  timestamp: string;
  service: 'auth-service' | 'checkout-service';
  method: string;
  endpoint: string;
  traceparent: string;
  traceId: string;
  spanId: string;
  status: number;
  durationMs: number;
  payloadSummary?: string;
  error?: string;
}

export interface ServiceHealth {
  status: string;
  service: string;
  newrelic?: {
    configured: boolean;
    agentActive: boolean;
    appName: string;
  };
}
