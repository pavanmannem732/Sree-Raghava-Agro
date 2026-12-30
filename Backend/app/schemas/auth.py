from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    mobile: str = Field(..., min_length=10, max_length=15)
    pin: str = Field(..., min_length=4, max_length=12)


class OtpRequest(BaseModel):
    mobile: str = Field(..., min_length=10, max_length=15)


class OtpVerifyRequest(BaseModel):
    mobile: str = Field(..., min_length=10, max_length=15)
    otp: str = Field(..., min_length=4, max_length=6)


class ChangePinRequest(BaseModel):
    current_pin: str = Field(..., min_length=4, max_length=12)
    new_pin: str = Field(..., min_length=4, max_length=12)


class ProfileUpdateRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    business_name: str | None = Field(default=None, min_length=2, max_length=200)
    village: str | None = Field(default=None, max_length=120)
    mandal: str | None = Field(default=None, max_length=120)
    district: str | None = Field(default=None, max_length=120)
    gst_number: str | None = Field(default=None, max_length=32)
