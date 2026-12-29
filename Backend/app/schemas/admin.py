from decimal import Decimal
from typing import Literal
from pydantic import BaseModel, Field


class DealerCreate(BaseModel):
    dealer_code: str = Field(..., min_length=2, max_length=32)
    business_name: str = Field(..., min_length=2, max_length=200)
    owner_name: str = Field(..., min_length=2, max_length=150)
    mobile: str = Field(..., min_length=10, max_length=15)
    village: str | None = None
    mandal: str | None = None
    district: str | None = None
    gst_number: str | None = None
    default_credit_limit: Decimal = Decimal("50000.00")
    owner_pin: str = Field(default="1234", min_length=4, max_length=12)


class DealerStatusUpdate(BaseModel):
    status: Literal["pending", "approved", "suspended"]


class UserCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    mobile: str = Field(..., min_length=10, max_length=15)
    pin: str = Field(..., min_length=4, max_length=12)
    role: Literal["company_admin", "dealer_owner", "dealer_staff"]
    dealer_id: str | None = None


class ProductCreate(BaseModel):
    sku: str = Field(..., min_length=2, max_length=50)
    name: str = Field(..., min_length=2, max_length=200)
    category: str | None = None
    unit: str = "Unit"
    default_price: Decimal = Field(default=Decimal("0.00"), ge=0)


class ProductUpdate(BaseModel):
    name: str | None = None
    category: str | None = None
    unit: str | None = None
    default_price: Decimal | None = Field(default=None, ge=0)
    is_active: bool | None = None
