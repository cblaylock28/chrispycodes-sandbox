from typing import List, Optional
from pydantic import BaseModel, Field
from datetime import datetime

class OrderItem(BaseModel):
    id: str = Field(..., example="prod_101")
    name: str = Field(..., example="Observability Pro License")
    price: float = Field(..., gt=0, example=49.99)
    quantity: int = Field(..., gt=0, example=2)

class CreateOrderRequest(BaseModel):
    user_id: Optional[str] = Field(default="usr_anonymous", example="usr_001")
    customer_email: str = Field(..., example="developer@chrispycodes.io")
    items: List[OrderItem] = Field(..., min_length=1)
    payment_method: str = Field(default="credit_card", example="credit_card")
    currency: str = Field(default="USD", example="USD")
    simulate_delay_ms: Optional[int] = Field(default=0, ge=0, le=5000, description="Inject latency to visualize trace waterfall")

class OrderResponse(BaseModel):
    order_id: str
    status: str
    user_id: str
    customer_email: str
    items: List[OrderItem]
    subtotal: float
    tax: float
    total: float
    currency: str
    payment_method: str
    created_at: datetime
    processing_time_ms: float

class OrderListResponse(BaseModel):
    total_orders: int
    orders: List[OrderResponse]

class SimulateErrorRequest(BaseModel):
    error_type: str = Field(default="PaymentGatewayTimeout", example="PaymentGatewayTimeout")
    message: str = Field(default="Simulated payment processor connection timeout", example="Payment failed")

class HealthResponse(BaseModel):
    status: str
    service: str
    environment: str
    timestamp: datetime
    newrelic: dict
    storage: dict
