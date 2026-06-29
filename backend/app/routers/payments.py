from fastapi import APIRouter, Depends, HTTPException, Query, status
from typing import Optional, List
from app.models.payment import Payment
from app.models.exam import Exam
from app.models.user import User
from app.models.school import School
from app.schemas.schemas import PaymentInitiate, PaymentApproval, ApiResponse
from app.utils.auth_deps import get_current_user, RoleChecker
from app.utils.pagination import get_paginated_list

router = APIRouter(prefix="/api/v1/payments", tags=["Payments"])

super_admin_only = RoleChecker(["super_admin"])
allowed_roles = RoleChecker(["super_admin", "school_admin"])

@router.post("/initiate")
async def initiate_payment(body: PaymentInitiate, current_user = Depends(get_current_user)):
    if current_user.role != "student":
        raise HTTPException(status_code=400, detail="Only students can initiate payments")
        
    exam = await Exam.get(body.examId)
    if not exam or not exam.isActive:
        raise HTTPException(status_code=404, detail="Exam not found")
        
    # Check if payment already exists
    existing = await Payment.find_one(
        Payment.studentId == str(current_user.id),
        Payment.examId == str(exam.id),
        Payment.isActive == True
    )
    if existing and existing.status == "approved":
        raise HTTPException(status_code=400, detail="Exam already paid for")
        
    payment = existing
    if not payment:
        payment = Payment(
            studentId=str(current_user.id),
            examId=str(exam.id),
            amount=body.amount,
            method=body.method,
            status="pending"
        )
        await payment.insert()
        
    # Generate dummy gateway URL
    gateway_url = f"http://127.0.0.1:5173/mock-payment?paymentId={payment.id}&amount={payment.amount}"
    
    return {
        "success": True,
        "data": {
            "paymentId": str(payment.id),
            "gatewayUrl": gateway_url,
            "status": payment.status
        }
    }

@router.post("/webhook")
async def payment_webhook(body: dict):
    # Auto-approves payment callback from payment gateway
    payment_id = body.get("paymentId")
    ref = body.get("gatewayRef", "TXN_MOCK_12345")
    
    if not payment_id:
        raise HTTPException(status_code=400, detail="paymentId is required")
        
    payment = await Payment.get(payment_id)
    if not payment or not payment.isActive:
        raise HTTPException(status_code=404, detail="Payment not found")
        
    payment.status = "approved"
    payment.gatewayRef = ref
    await payment.save()
    
    return {"success": True, "message": "Payment approved successfully via webhook"}

@router.get("")
async def list_payments(
    schoolId: Optional[str] = Query(None),
    examId: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1),
    all: bool = Query(False),
    current_user = Depends(allowed_roles)
):
    # School Admin constraint
    if current_user.role == "school_admin":
        schoolId = current_user.schoolId
        
    filters = [Payment.isActive == True]
    if examId:
        filters.append(Payment.examId == examId)
    if status:
        filters.append(Payment.status == status)
        
    # If schoolId filter is present, we must first fetch all students of that school
    student_ids = []
    if schoolId:
        students = await User.find(User.schoolId == schoolId, User.role == "student", User.isActive == True).to_list()
        student_ids = [str(s.id) for s in students]
        
        # In Beanie, to search in a list:
        from beanie.operators import In
        filters.append(In(Payment.studentId, student_ids))
        
    from beanie.operators import And
    query_filter = And(*filters) if len(filters) > 1 else (filters[0] if filters else None)
    
    res = await get_paginated_list(
        model=Payment,
        page=page,
        limit=limit,
        query_filter=query_filter,
        all_records=all
    )
    
    # Enrich details for the UI (Student name, school name, exam title)
    enriched_data = []
    data_list = res["data"] if all else res["data"]["data"]
    
    for item in data_list:
        p_dict = item.model_dump() if hasattr(item, "model_dump") else dict(item)
        p_dict["id"] = str(item.id)
        
        student = await User.get(p_dict["studentId"])
        exam = await Exam.get(p_dict["examId"])
        
        school_name = "Unknown School"
        if student and student.schoolId:
            sch = await School.get(student.schoolId)
            if sch:
                school_name = sch.name
                
        p_dict["studentName"] = student.name if student else "Unknown Student"
        p_dict["studentMobile"] = student.mobile if student else ""
        p_dict["examTitle"] = exam.title if exam else "Unknown Exam"
        p_dict["schoolName"] = school_name
        enriched_data.append(p_dict)
        
    if all:
        return {"success": True, "data": enriched_data, "total": len(enriched_data)}
    else:
        res["data"]["data"] = enriched_data
        return res

@router.put("/{id}/approve")
async def approve_payment(id: str, current_user = Depends(super_admin_only)):
    payment = await Payment.get(id)
    if not payment or not payment.isActive:
        raise HTTPException(status_code=404, detail="Payment not found")
        
    payment.status = "approved"
    payment.approvedBy = str(current_user.id)
    await payment.save()
    return {"success": True, "data": payment, "message": "Payment approved manually"}

@router.put("/{id}/reject")
async def reject_payment(id: str, current_user = Depends(super_admin_only)):
    payment = await Payment.get(id)
    if not payment or not payment.isActive:
        raise HTTPException(status_code=404, detail="Payment not found")
        
    payment.status = "rejected"
    await payment.save()
    return {"success": True, "data": payment, "message": "Payment rejected"}

@router.put("/bulk-approve")
async def bulk_approve_payments(paymentIds: List[str], current_user = Depends(super_admin_only)):
    if not paymentIds:
        raise HTTPException(status_code=400, detail="paymentIds list is empty")
        
    payments = await Payment.find(Payment.isActive == True).to_list()
    # Manual update for each to trigger pre/post save hooks if any
    count = 0
    for p in payments:
        if str(p.id) in paymentIds:
            p.status = "approved"
            p.approvedBy = str(current_user.id)
            await p.save()
            count += 1
            
    return {"success": True, "message": f"Successfully approved {count} payments"}
