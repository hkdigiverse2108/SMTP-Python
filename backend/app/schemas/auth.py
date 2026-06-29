from pydantic import BaseModel, EmailStr
from typing import Optional, Any
from datetime import datetime

class LoginRequest(BaseModel):
    mobile: str
    password: str

class StudentLoginRequest(BaseModel):
    otr: str
    dob: str  # DD/MM/YYYY

class ForgotOtrRequest(BaseModel):
    email: EmailStr

class ChangePasswordRequest(BaseModel):
    oldPassword: str
    newPassword: str

class UserResponse(BaseModel):
    id: str
    name: str
    mobile: str
    email: Optional[str] = None
    role: str
    schoolId: Optional[str] = None
    standard: Optional[str] = None
    division: Optional[str] = None
    rollNo: Optional[str] = None
    otr: Optional[str] = None
    passwordText: Optional[str] = None
    createdAt: datetime
    updatedAt: datetime

    class Config:
        from_attributes = True

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class ApiResponse(BaseModel):
    success: bool
    data: Optional[Any] = None
    message: Optional[str] = None

class ProfileUpdateRequest(BaseModel):
    name: str
    email: Optional[EmailStr] = None
    mobile: str

