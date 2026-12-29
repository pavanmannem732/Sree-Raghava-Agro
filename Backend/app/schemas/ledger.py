from datetime import date
from decimal import Decimal
from typing import Literal
from pydantic import BaseModel, Field


class CreditSaleItemCreate(BaseModel):
    product_id: str | None = None
    product_name: str = Field(..., min_length=1, max_length=200)
    quantity: Decimal = Field(..., gt=0)
    unit_price: Decimal = Field(..., ge=0)


class CreditSaleCreate(BaseModel):
    farmer_id: str
    invoice_number: str = Field(..., min_length=1, max_length=80)
    sale_date: date
    due_date: date
    items: list[CreditSaleItemCreate] = Field(..., min_length=1)
    notes: str | None = None


class PaymentCreate(BaseModel):
    credit_sale_id: str
    amount: Decimal = Field(..., gt=0)
    payment_date: date
    payment_method: Literal["cash", "upi", "bank", "other"]
    reference_number: str | None = None
    notes: str | None = None


class CreditAdjustmentCreate(BaseModel):
    credit_sale_id: str
    adjustment_type: Literal["credit_note", "return", "reversal", "discount"]
    amount: Decimal = Field(..., gt=0)
    reason: str = Field(..., min_length=3, max_length=400)
