import time
import asyncio
import uuid
from datetime import datetime
from typing import List, Dict
from fastapi import APIRouter, HTTPException, Header, status

# Safe New Relic agent import
try:
    import newrelic.agent
    has_newrelic = True
except ImportError:
    has_newrelic = False

from app.models import (
    CreateOrderRequest,
    OrderResponse,
    OrderListResponse,
    SimulateErrorRequest
)

router = APIRouter(prefix="/api/checkout", tags=["Checkout & Orders"])

# In-memory orders database for sandbox state
ORDERS_DB: Dict[str, dict] = {}

@router.post(
    "/orders",
    response_model=OrderResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Place a new order",
    description="Creates an order, records New Relic custom attributes and custom event 'OrderPlaced'."
)
async def create_order(
    payload: CreateOrderRequest,
    traceparent: str = Header(None, alias="traceparent"),
    authorization: str = Header(None, alias="authorization")
):
    start_time = time.time()
    order_id = f"ord_{uuid.uuid4().hex[:12]}"
    
    # Calculate order financial totals
    subtotal = sum(item.price * item.quantity for item in payload.items)
    tax = round(subtotal * 0.0825, 2)  # 8.25% mock tax
    total = round(subtotal + tax, 2)
    total_quantity = sum(item.quantity for item in payload.items)

    # Optional simulated latency for demonstrating distributed tracing waterfall
    if payload.simulate_delay_ms > 0:
        await asyncio.sleep(payload.simulate_delay_ms / 1000.0)

    processing_time_ms = round((time.time() - start_time) * 1000, 2)
    created_at = datetime.utcnow()

    order_record = {
        "order_id": order_id,
        "status": "completed",
        "user_id": payload.user_id,
        "customer_email": payload.customer_email,
        "items": [item.dict() for item in payload.items],
        "subtotal": round(subtotal, 2),
        "tax": tax,
        "total": total,
        "currency": payload.currency,
        "payment_method": payload.payment_method,
        "created_at": created_at,
        "processing_time_ms": processing_time_ms
    }

    # Store in memory
    ORDERS_DB[order_id] = order_record

    # Enrich New Relic APM Transaction with Custom Parameters & Events
    if has_newrelic:
        try:
            # 1. Custom Transaction Attributes (visible in Transaction Overview)
            newrelic.agent.add_custom_parameter("order.id", order_id)
            newrelic.agent.add_custom_parameter("order.total", total)
            newrelic.agent.add_custom_parameter("order.subtotal", round(subtotal, 2))
            newrelic.agent.add_custom_parameter("order.tax", tax)
            newrelic.agent.add_custom_parameter("order.currency", payload.currency)
            newrelic.agent.add_custom_parameter("order.items_count", total_quantity)
            newrelic.agent.add_custom_parameter("order.payment_method", payload.payment_method)
            newrelic.agent.add_custom_parameter("user.id", payload.user_id)
            newrelic.agent.add_custom_parameter("user.email", payload.customer_email)

            # 2. Custom Business Event (Queryable in NRQL: SELECT * FROM OrderPlaced)
            newrelic.agent.record_custom_event(
                "OrderPlaced",
                {
                    "orderId": order_id,
                    "userId": payload.user_id,
                    "customerEmail": payload.customer_email,
                    "totalAmount": total,
                    "itemsCount": total_quantity,
                    "paymentMethod": payload.payment_method,
                    "processingTimeMs": processing_time_ms,
                    "environment": "sandbox"
                }
            )
        except Exception as nr_err:
            print(f"[New Relic] Telemetry recording warning: {nr_err}")

    return OrderResponse(**order_record)

@router.get(
    "/orders",
    response_model=OrderListResponse,
    summary="List recent orders"
)
async def list_orders(limit: int = 20):
    orders = list(ORDERS_DB.values())[-limit:]
    orders.reverse()
    return OrderListResponse(
        total_orders=len(ORDERS_DB),
        orders=[OrderResponse(**o) for o in orders]
    )

@router.get(
    "/orders/{order_id}",
    response_model=OrderResponse,
    summary="Get order by ID"
)
async def get_order(order_id: str):
    if order_id not in ORDERS_DB:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Order {order_id} not found"
        )
    return OrderResponse(**ORDERS_DB[order_id])

@router.post(
    "/simulate-error",
    summary="Simulate an error for New Relic Error Inbox testing",
    description="Deliberately triggers an unhandled exception recorded into New Relic Error Inbox."
)
async def simulate_error(payload: SimulateErrorRequest):
    err_msg = f"[{payload.error_type}] {payload.message}"
    
    if has_newrelic:
        try:
            # Notice error explicitly in New Relic
            newrelic.agent.notice_error(
                attributes={
                    "error_simulation": True,
                    "error_type": payload.error_type,
                    "test_runner": "chrispycodes-sandbox"
                }
            )
        except Exception:
            pass

    raise HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail={
            "error": payload.error_type,
            "message": payload.message,
            "simulated": True,
            "timestamp": datetime.utcnow().isoformat()
        }
    )
