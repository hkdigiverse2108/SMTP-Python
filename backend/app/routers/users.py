from fastapi import APIRouter, Depends, HTTPException, Query, status
from typing import Optional
import secrets
import string
from app.models.user import User
from app.models.school import School
from app.schemas.schemas import UserCreate, UserUpdate, ApiResponse
from app.utils.auth_deps import RoleChecker
from app.utils.auth_helper import hash_password
from app.utils.pagination import get_paginated_list
from app.config import settings
from app.utils.email import send_email

router = APIRouter(prefix="/api/v1/users", tags=["Users (School Admins)"])

admin_only = RoleChecker(["super_admin"])

@router.get("")
async def list_users(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1),
    search: Optional[str] = Query(None),
    schoolId: Optional[str] = Query(None),
    all: bool = Query(False),
    current_user = Depends(admin_only)
):
    query_filter = None
    if schoolId:
        query_filter = User.schoolId == schoolId
    
    # We only list school admins here
    role_filter = User.role == "school_admin"
    if query_filter:
        from beanie.operators import And
        combined_filter = And(role_filter, query_filter)
    else:
        combined_filter = role_filter

    res = await get_paginated_list(
        model=User,
        page=page,
        limit=limit,
        search=search,
        search_fields=["name", "mobile", "email"],
        query_filter=combined_filter,
        all_records=all
    )
    return res

@router.get("/{id}")
async def get_user(id: str, current_user = Depends(admin_only)):
    user = await User.get(id)
    if not user or not user.isActive:
        raise HTTPException(status_code=404, detail="User not found")
    return {"success": True, "data": user}

@router.post("", status_code=status.HTTP_201_CREATED)
async def create_user(body: UserCreate, current_user = Depends(admin_only)):
    # Verify school exists
    school = await School.get(body.schoolId)
    if not school or not school.isActive:
        raise HTTPException(status_code=404, detail="School not found")
    
    # Verify mobile uniqueness
    existing_user = await User.find_one(User.mobile == body.mobile, User.isActive == True)
    if existing_user:
        raise HTTPException(status_code=400, detail="Mobile number already registered")

    # Auto-generate password if not provided
    password = body.password
    if not password:
        alphabet = string.ascii_letters + string.digits
        password = ''.join(secrets.choice(alphabet) for i in range(8))
    
    hashed_pwd = hash_password(password)

    user = User(
        name=body.name,
        mobile=body.mobile,
        email=str(body.email) if body.email else None,
        passwordHash=hashed_pwd,
        role="school_admin",
        schoolId=body.schoolId,
        passwordText=password
    )
    await user.insert()
    
    # Email sending
    if user.email:
        subject = "School Admin Account Created"
        body_html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;">
          <h2 style="color: #0f172a; border-bottom: 2px solid #3b82f6; padding-bottom: 10px; margin-top: 0;">School Admin Account</h2>
          <p style="color: #475569; font-size: 16px;">Hello <strong>{user.name}</strong>,</p>
          <p style="color: #475569; font-size: 16px;">An administrator account has been created for you at {school.name}. Please find your credentials below:</p>
          <div style="background-color: #f8fafc; padding: 15px; border-radius: 8px; border: 1px solid #e2e8f0; margin: 20px 0;">
            <p style="margin: 0 0 8px 0; color: #475569; font-size: 14px;"><strong>Username (Mobile):</strong> {user.mobile}</p>
            <p style="margin: 0; color: #475569; font-size: 14px;"><strong>Password:</strong> {password}</p>
          </div>
          <p style="color: #475569; font-size: 16px; line-height: 1.5;">To sign in to your admin panel, please click the button below:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="{settings.FRONTEND_URL}/adminlogin" style="background-color: #3b82f6; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 16px; display: inline-block;">Go to Login Dashboard</a>
          </div>
          <p style="color: #94a3b8; font-size: 12px; text-align: center; margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 15px;">Please change your password after logging in for the first time.</p>
        </div>
        """
        send_email(user.email, subject, body_html)
    
    # Return password in response data for admin convenience
    user_data = user.model_dump()
    user_data["id"] = str(user.id)
    user_data.pop("passwordHash", None)
    user_data["password"] = password

    return {"success": True, "data": user_data, "message": "Created"}

@router.put("/{id}")
async def update_user(id: str, body: UserUpdate, current_user = Depends(admin_only)):
    user = await User.get(id)
    if not user or not user.isActive:
        raise HTTPException(status_code=404, detail="User not found")
    
    if body.schoolId:
        school = await School.get(body.schoolId)
        if not school or not school.isActive:
            raise HTTPException(status_code=404, detail="School not found")
            
    update_data = body.model_dump(exclude_unset=True)
    for k, v in update_data.items():
        setattr(user, k, v)
        
    await user.save()
    return {"success": True, "data": user}

@router.delete("/{id}")
async def delete_user(id: str, current_user = Depends(admin_only)):
    user = await User.get(id)
    if not user or not user.isActive:
        raise HTTPException(status_code=404, detail="User not found")
    
    user.isActive = False
    await user.save()
    return {"success": True, "message": "Deleted successfully"}
