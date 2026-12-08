
from pydantic import BaseModel, EmailStr, Field, model_validator


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr | None = None
    mobile: str | None = None

    @model_validator(mode="after")
    def validate_contact(self):
        if bool(self.email) == bool(self.mobile):
            raise ValueError("Provide either email or mobile, not both.")

        if self.mobile:
            number = self.mobile.strip().replace(" ", "")
            if number.startswith("+91"):
                number = number[3:]
            if not (len(number) == 10 and number.isdigit()
                    and number[0] in "6789"):
                raise ValueError("Invalid Indian mobile number.")
            self.mobile = number

        if self.email:
            self.email = self.email.lower().strip()

        return self


class SendOTPRequest(BaseModel):
    email: EmailStr | None = None
    mobile: str | None = None

    @model_validator(mode="after")
    def validate_contact(self):
        if bool(self.email) == bool(self.mobile):
            raise ValueError("Provide either email or mobile, not both.")

        if self.mobile:
            number = self.mobile.strip().replace(" ", "")
            if number.startswith("+91"):
                number = number[3:]
            if not (len(number) == 10 and number.isdigit()
                    and number[0] in "6789"):
                raise ValueError("Invalid Indian mobile number.")
            self.mobile = number

        if self.email:
            self.email = self.email.lower().strip()

        return self


class VerifyOTPRequest(SendOTPRequest):
    otp: str = Field(pattern=r"^\d{6}$")


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    id: int
    name: str
    email: str | None
    mobile: str | None
    role: str
    is_verified: bool

    model_config = {"from_attributes": True}
