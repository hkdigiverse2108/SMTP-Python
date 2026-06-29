from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from typing import Optional
import io
import csv
from app.models.user import User
from app.models.school import School
from app.schemas.schemas import StudentCreate, StudentUpdate, ApiResponse
from app.utils.auth_deps import get_current_user, RoleChecker
from app.utils.auth_helper import generate_otr
from app.utils.pagination import get_paginated_list
from app.config import settings
from app.utils.email import send_email

router = APIRouter(prefix="/api/v1/students", tags=["Students"])

allowed_roles = RoleChecker(["super_admin", "school_admin"])
super_admin_only = RoleChecker(["super_admin"])

@router.get("")
async def list_students(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1),
    search: Optional[str] = Query(None),
    schoolId: Optional[str] = Query(None),
    standard: Optional[str] = Query(None),
    division: Optional[str] = Query(None),
    all: bool = Query(False),
    current_user = Depends(allowed_roles)
):
    # Enforce School Admin restriction
    if current_user.role == "school_admin":
        schoolId = current_user.schoolId

    filters = [User.role == "student"]
    if schoolId:
        filters.append(User.schoolId == schoolId)
    if standard:
        filters.append(User.standard == standard)
    if division:
        filters.append(User.division == division)

    from beanie.operators import And
    combined_filter = And(*filters) if len(filters) > 1 else filters[0]

    res = await get_paginated_list(
        model=User,
        page=page,
        limit=limit,
        search=search,
        search_fields=["name", "mobile", "email", "otr"],
        query_filter=combined_filter,
        all_records=all
    )
    return res

@router.get("/export")
async def export_students(
    schoolId: Optional[str] = Query(None),
    standard: Optional[str] = Query(None),
    current_user = Depends(allowed_roles)
):
    if current_user.role == "school_admin":
        schoolId = current_user.schoolId

    filters = [User.role == "student", User.isActive == True]
    if schoolId:
        filters.append(User.schoolId == schoolId)
    if standard:
        filters.append(User.standard == standard)

    from beanie.operators import And
    combined_filter = And(*filters) if len(filters) > 1 else filters[0]
    students = await User.find(combined_filter).to_list()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["OTR", "Name", "Mobile", "Email", "DOB", "Standard", "Division", "Roll No"])

    for student in students:
        writer.writerow([
            student.otr,
            student.name,
            student.mobile,
            student.email or "",
            student.dob or "",
            student.standard or "",
            student.division or "",
            student.rollNo or ""
        ])

    output.seek(0)
    
    headers = {
        'Content-Disposition': 'attachment; filename="students.csv"',
        'Content-Type': 'text/csv'
    }
    return StreamingResponse(io.BytesIO(output.getvalue().encode("utf-8")), headers=headers)

@router.get("/{id}")
async def get_student(id: str, current_user = Depends(allowed_roles)):
    student = await User.get(id)
    if not student or not student.isActive or student.role != "student":
        raise HTTPException(status_code=404, detail="Student not found")
    
    if current_user.role == "school_admin" and student.schoolId != current_user.schoolId:
        raise HTTPException(status_code=403, detail="Forbidden")

    return {"success": True, "data": student}

@router.post("", status_code=status.HTTP_201_CREATED)
async def register_student(body: StudentCreate, current_user = Depends(allowed_roles)):
    if current_user.role == "school_admin" and body.schoolId != current_user.schoolId:
        raise HTTPException(status_code=403, detail="Cannot register students for other schools")

    # Verify school exists
    school = await School.get(body.schoolId)
    if not school or not school.isActive:
        raise HTTPException(status_code=404, detail="School not found")

    # Generate unique 8-digit OTR
    otr = generate_otr()
    while await User.find_one(User.otr == otr):
        otr = generate_otr()

    student = User(
        name=body.name,
        mobile=body.mobile,
        email=str(body.email) if body.email else None,
        dob=body.dob,
        otr=otr,
        role="student",
        schoolId=body.schoolId,
        standard=body.standard,
        division=body.division,
        rollNo=body.rollNo
    )
    await student.insert()

    # Email sending
    if student.email:
        subject = "Student Account Registered - Competitive Exam Platform"
        body_html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;">
          <h2 style="color: #0f172a; border-bottom: 2px solid #3b82f6; padding-bottom: 10px; margin-top: 0;">Student Portal Credentials</h2>
          <p style="color: #475569; font-size: 16px;">Hello <strong>{student.name}</strong>,</p>
          <p style="color: #475569; font-size: 16px;">You have been registered successfully as a student. Please use the credentials below to log in to your dashboard:</p>
          <div style="background-color: #f8fafc; padding: 15px; border-radius: 8px; border: 1px solid #e2e8f0; margin: 20px 0;">
            <p style="margin: 0 0 8px 0; color: #475569; font-size: 14px;"><strong>One-Time Registration (OTR):</strong> {student.otr}</p>
            <p style="margin: 0; color: #475569; font-size: 14px;"><strong>Date of Birth (DOB):</strong> {student.dob}</p>
          </div>
          <p style="color: #475569; font-size: 16px; line-height: 1.5;">To sign in to your student dashboard, please click the button below:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="{settings.FRONTEND_URL}/student-login" style="background-color: #3b82f6; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 16px; display: inline-block;">Go to Student Login</a>
          </div>
          <p style="color: #94a3b8; font-size: 12px; text-align: center; margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 15px;">If you have any questions, please contact your school administrator.</p>
        </div>
        """
        send_email(student.email, subject, body_html)

    return {"success": True, "data": student, "message": "Created"}

@router.put("/{id}")
async def update_student(id: str, body: StudentUpdate, current_user = Depends(allowed_roles)):
    student = await User.get(id)
    if not student or not student.isActive or student.role != "student":
        raise HTTPException(status_code=404, detail="Student not found")

    if current_user.role == "school_admin" and student.schoolId != current_user.schoolId:
        raise HTTPException(status_code=403, detail="Forbidden")

    if body.schoolId:
        if current_user.role == "school_admin" and body.schoolId != current_user.schoolId:
            raise HTTPException(status_code=403, detail="Forbidden")
        school = await School.get(body.schoolId)
        if not school or not school.isActive:
            raise HTTPException(status_code=404, detail="School not found")

    update_data = body.model_dump(exclude_unset=True)
    for k, v in update_data.items():
        setattr(student, k, v)

    await student.save()
    return {"success": True, "data": student}

@router.delete("/{id}")
async def delete_student(id: str, current_user = Depends(super_admin_only)):
    student = await User.get(id)
    if not student or not student.isActive or student.role != "student":
        raise HTTPException(status_code=404, detail="Student not found")

    student.isActive = False
    await student.save()
    return {"success": True, "message": "Deleted successfully"}
