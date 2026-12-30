from decimal import Decimal
from pydantic import BaseModel, Field


class FarmerCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    mobile: str = Field(..., min_length=10, max_length=15)
    village: str = Field(..., min_length=2, max_length=120)
    mandal: str = Field(..., min_length=2, max_length=120)
    district: str = Field(..., min_length=2, max_length=120)
    father_or_spouse_name: str | None = None
    land_acres: Decimal | None = Field(default=None, ge=0)
    primary_crops: str | None = None
    credit_limit: Decimal = Field(default=Decimal("50000.00"), ge=0)
    consent_obtained: bool = True
    consent_notes: str | None = "Verbal/written consent recorded at registration"


class FarmerMobileUpdate(BaseModel):
    new_mobile: str = Field(..., min_length=10, max_length=15)
    verification_note: str = Field(..., min_length=3, max_length=300)


class FarmerMobileOtpRequest(BaseModel):
    new_mobile: str = Field(..., min_length=10, max_length=15)
    verification_note: str = Field(..., min_length=3, max_length=300)


class FarmerMobileOtpVerify(BaseModel):
    new_mobile: str = Field(..., min_length=10, max_length=15)
    otp: str = Field(..., min_length=4, max_length=6)
    verification_note: str = Field(..., min_length=3, max_length=300)
