from fastapi import APIRouter, Depends, HTTPException, Query, status
from typing import Optional, Dict
from datetime import datetime
from app.models.exam import Exam
from app.models.payment import Payment
from app.schemas.schemas import ExamCreate, ExamUpdate, ApiResponse
from app.utils.auth_deps import get_current_user, RoleChecker
from app.utils.pagination import get_paginated_list

router = APIRouter(prefix="/api/v1/exams", tags=["Exams"])

super_admin_only = RoleChecker(["super_admin"])
allowed_roles = RoleChecker(["super_admin", "school_admin", "student"])

@router.get("")
async def list_exams(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1),
    search: Optional[str] = Query(None),
    all: bool = Query(False),
    current_user = Depends(allowed_roles)
):
    res = await get_paginated_list(
        model=Exam,
        page=page,
        limit=limit,
        search=search,
        search_fields=["title", "type"],
        all_records=all
    )
    return res

@router.get("/active")
async def list_active_exams(current_user = Depends(get_current_user)):
    if current_user.role != "student":
        raise HTTPException(status_code=400, detail="Only students can access active exams list")
    
    # Active exams where endDate >= current date
    now = datetime.utcnow()
    # We can query Beanie
    exams = await Exam.find(Exam.endDate >= now, Exam.isActive == True).to_list()
    
    # Check payment status for each exam for this student
    exams_data = []
    for exam in exams:
        payment = await Payment.find_one(
            Payment.studentId == str(current_user.id),
            Payment.examId == str(exam.id),
            Payment.isActive == True
        )
        payment_status = payment.status if payment else "unpaid"
        
        exam_dict = exam.model_dump()
        exam_dict["id"] = str(exam.id)
        exam_dict["paymentStatus"] = payment_status
        exams_data.append(exam_dict)
        
    return {"success": True, "data": exams_data}

@router.get("/{id}")
async def get_exam(id: str, current_user = Depends(allowed_roles)):
    exam = await Exam.get(id)
    if not exam or not exam.isActive:
        raise HTTPException(status_code=404, detail="Exam not found")
    return {"success": True, "data": exam}

@router.post("", status_code=status.HTTP_201_CREATED)
async def create_exam(body: ExamCreate, current_user = Depends(super_admin_only)):
    exam = Exam(
        title=body.title,
        type=body.type,
        fee=body.fee,
        startDate=body.startDate,
        endDate=body.endDate,
        totalQuestions=body.totalQuestions,
        positiveMark=body.positiveMark,
        negativeMark=body.negativeMark,
        language=body.language,
        subjectDistribution=body.subjectDistribution
    )
    await exam.insert()
    return {"success": True, "data": exam, "message": "Created"}

@router.put("/{id}")
async def update_exam(id: str, body: ExamUpdate, current_user = Depends(super_admin_only)):
    exam = await Exam.get(id)
    if not exam or not exam.isActive:
        raise HTTPException(status_code=404, detail="Exam not found")
        
    update_data = body.model_dump(exclude_unset=True)
    for k, v in update_data.items():
        setattr(exam, k, v)
        
    await exam.save()
    return {"success": True, "data": exam}

@router.put("/{id}/toggle-result")
async def toggle_result(id: str, current_user = Depends(super_admin_only)):
    exam = await Exam.get(id)
    if not exam or not exam.isActive:
        raise HTTPException(status_code=404, detail="Exam not found")
        
    exam.isResultPublished = not exam.isResultPublished
    await exam.save()
    
    return {
        "success": True,
        "data": exam,
        "message": f"Result publish status set to {exam.isResultPublished}"
    }

@router.delete("/{id}")
async def delete_exam(id: str, current_user = Depends(super_admin_only)):
    exam = await Exam.get(id)
    if not exam or not exam.isActive:
        raise HTTPException(status_code=404, detail="Exam not found")
        
    exam.isActive = False
    await exam.save()
    return {"success": True, "message": "Deleted successfully"}
