from fastapi import APIRouter, Depends, HTTPException, status
from datetime import timedelta
from app.schemas.auth import (
    LoginRequest, StudentLoginRequest, ForgotOtrRequest,
    ChangePasswordRequest, TokenResponse, UserResponse, ApiResponse,
    ProfileUpdateRequest
)
from app.models.user import User
from app.utils.auth_helper import verify_password, hash_password, create_access_token
from app.utils.auth_deps import get_current_user
from app.config import settings
from app.utils.email import send_email
import logging

router = APIRouter(prefix="/api/v1/auth", tags=["Auth"])

def user_to_response(user: User) -> UserResponse:
    return UserResponse(
        id=str(user.id),
        name=user.name,
        mobile=user.mobile,
        email=user.email,
        role=user.role,
        schoolId=str(user.schoolId) if user.schoolId else None,
        standard=user.standard,
        division=user.division,
        rollNo=user.rollNo,
        otr=user.otr,
        passwordText=user.passwordText,
        createdAt=user.createdAt,
        updatedAt=user.updatedAt
    )

@router.post("/login", response_model=TokenResponse)
async def login(body: LoginRequest):
    user = await User.find_one(User.mobile == body.mobile, User.isActive == True)
    if not user or not user.passwordHash:
        raise HTTPException(status_code=401, detail="Invalid mobile number or password")
    
    if not verify_password(body.password, user.passwordHash):
        raise HTTPException(status_code=401, detail="Invalid mobile number or password")
    
    token = create_access_token({"sub": str(user.id), "role": user.role})
    return TokenResponse(
        access_token=token,
        user=user_to_response(user)
    )

@router.post("/student-login", response_model=TokenResponse)
async def student_login(body: StudentLoginRequest):
    # Student login uses OTR + DOB (birthdate DD/MM/YYYY)
    user = await User.find_one(User.otr == body.otr, User.dob == body.dob, User.isActive == True)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid OTR or Date of Birth")
    
    token = create_access_token({"sub": str(user.id), "role": user.role})
    return TokenResponse(
        access_token=token,
        user=user_to_response(user)
    )

@router.post("/forgot-otr", response_model=ApiResponse)
async def forgot_otr(body: ForgotOtrRequest):
    user = await User.find_one(User.email == str(body.email), User.role == "student", User.isActive == True)
    if not user:
        raise HTTPException(status_code=404, detail="Student with this email not found")
    
    # Draft and send email
    subject = "OTR Recovery Details"
    body_html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;">
      <h2 style="color: #0f172a; border-bottom: 2px solid #3b82f6; padding-bottom: 10px; margin-top: 0;">OTR Recovery Details</h2>
      <p style="color: #475569; font-size: 16px;">Hello <strong>{user.name}</strong>,</p>
      <p style="color: #475569; font-size: 16px;">You requested to recover your One-Time Registration (OTR) number. Please find your details below:</p>
      <div style="background-color: #f8fafc; padding: 15px; border-radius: 8px; border: 1px solid #e2e8f0; margin: 20px 0; text-align: center;">
        <p style="margin: 0; color: #64748b; font-size: 14px; text-transform: uppercase; font-weight: bold;">Your OTR Number</p>
        <p style="margin: 5px 0 0 0; color: #3b82f6; font-size: 24px; font-weight: bold; font-family: monospace;">{user.otr}</p>
      </div>
      <p style="color: #475569; font-size: 16px; line-height: 1.5;">To sign in to your student dashboard, please click the button below:</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="{settings.FRONTEND_URL}/student-login" style="background-color: #3b82f6; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 16px; display: inline-block;">Go to Student Login</a>
      </div>
      <p style="color: #94a3b8; font-size: 12px; text-align: center; margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 15px;">If you did not request this, you can safely ignore this email.</p>
    </div>
    """
    
    send_email(user.email, subject, body_html)
    return ApiResponse(
        success=True,
        message="Your OTR has been sent to your registered email address"
    )

@router.post("/refresh", response_model=TokenResponse)
async def refresh_token(current_user: User = Depends(get_current_user)):
    token = create_access_token({"sub": str(current_user.id), "role": current_user.role})
    return TokenResponse(
        access_token=token,
        user=user_to_response(current_user)
    )

@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    return user_to_response(current_user)

@router.put("/change-password", response_model=ApiResponse)
async def change_password(body: ChangePasswordRequest, current_user: User = Depends(get_current_user)):
    if not current_user.passwordHash or not verify_password(body.oldPassword, current_user.passwordHash):
        raise HTTPException(status_code=400, detail="Invalid old password")
    
    current_user.passwordHash = hash_password(body.newPassword)
    await current_user.save()
    return ApiResponse(
        success=True,
        message="Password updated successfully"
    )

@router.put("/profile", response_model=UserResponse)
async def update_profile(body: ProfileUpdateRequest, current_user: User = Depends(get_current_user)):
    # If mobile is changed, verify uniqueness
    if body.mobile != current_user.mobile:
        existing = await User.find_one(User.mobile == body.mobile, User.isActive == True)
        if existing:
            raise HTTPException(status_code=400, detail="Mobile number already registered by another user")
            
    current_user.name = body.name
    current_user.email = str(body.email) if body.email else None
    current_user.mobile = body.mobile
    await current_user.save()
    return user_to_response(current_user)

