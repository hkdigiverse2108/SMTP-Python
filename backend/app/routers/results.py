from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Optional
from app.models.attempt import ExamAttempt
from app.models.exam import Exam
from app.models.user import User
from app.models.school import School
from app.utils.auth_deps import get_current_user, RoleChecker

router = APIRouter(prefix="/api/v1/results", tags=["Results & Rankings"])

allowed_roles = RoleChecker(["super_admin", "school_admin", "student"])

@router.get("/exam/{examId}/overall")
async def get_overall_rankings(examId: str, current_user = Depends(allowed_roles)):
    exam = await Exam.get(examId)
    if not exam or not exam.isActive:
        raise HTTPException(status_code=404, detail="Exam not found")
        
    # Check if student is attempting to view result before it is published
    if current_user.role == "student" and not exam.isResultPublished:
        raise HTTPException(status_code=403, detail="Results are not published yet")
        
    # Fetch all completed attempts for this exam
    attempts = await ExamAttempt.find(
        ExamAttempt.examId == examId,
        ExamAttempt.submittedAt != None,
        ExamAttempt.isActive == True
    ).to_list()
    
    # Enrich with student details
    rankings = []
    for att in attempts:
        student = await User.get(att.studentId)
        if not student:
            continue
            
        school = await School.get(student.schoolId)
        rankings.append({
            "attemptId": str(att.id),
            "studentId": str(student.id),
            "studentName": student.name,
            "rollNo": student.rollNo,
            "standard": student.standard,
            "division": student.division,
            "schoolName": school.name if school else "Unknown School",
            "schoolId": student.schoolId,
            "score": att.score,
            "timeTaken": att.timeTaken,
            "submittedAt": att.submittedAt
        })
        
    # Sort rankings: score DESC, then timeTaken ASC (lower time is better)
    rankings.sort(key=lambda x: (-x["score"], x["timeTaken"]))
    
    # Assign ranks
    for index, item in enumerate(rankings):
        item["rank"] = index + 1
        
    return {"success": True, "data": rankings}

@router.get("/exam/{examId}/school/{schoolId}")
async def get_school_rankings(examId: str, schoolId: str, current_user = Depends(allowed_roles)):
    exam = await Exam.get(examId)
    if not exam or not exam.isActive:
        raise HTTPException(status_code=404, detail="Exam not found")
        
    if current_user.role == "student" and not exam.isResultPublished:
        raise HTTPException(status_code=403, detail="Results are not published yet")
        
    if current_user.role == "school_admin" and schoolId != current_user.schoolId:
        raise HTTPException(status_code=403, detail="Forbidden")
        
    # Fetch all completed attempts for this exam
    attempts = await ExamAttempt.find(
        ExamAttempt.examId == examId,
        ExamAttempt.submittedAt != None,
        ExamAttempt.isActive == True
    ).to_list()
    
    # Filter and enrich school-wise
    rankings = []
    for att in attempts:
        student = await User.get(att.studentId)
        if not student or student.schoolId != schoolId:
            continue
            
        school = await School.get(student.schoolId)
        rankings.append({
            "attemptId": str(att.id),
            "studentId": str(student.id),
            "studentName": student.name,
            "rollNo": student.rollNo,
            "standard": student.standard,
            "division": student.division,
            "schoolName": school.name if school else "Unknown School",
            "score": att.score,
            "timeTaken": att.timeTaken,
            "submittedAt": att.submittedAt
        })
        
    # Sort rankings: score DESC, timeTaken ASC
    rankings.sort(key=lambda x: (-x["score"], x["timeTaken"]))
    
    # Assign ranks
    for index, item in enumerate(rankings):
        item["rank"] = index + 1
        
    return {"success": True, "data": rankings}

@router.get("/student/{studentId}")
async def get_student_results(studentId: str, current_user = Depends(allowed_roles)):
    if current_user.role == "student" and str(current_user.id) != studentId:
        raise HTTPException(status_code=403, detail="Forbidden")
        
    if current_user.role == "school_admin":
        student = await User.get(studentId)
        if not student or student.schoolId != current_user.schoolId:
            raise HTTPException(status_code=403, detail="Forbidden")
            
    attempts = await ExamAttempt.find(
        ExamAttempt.studentId == studentId,
        ExamAttempt.submittedAt != None,
        ExamAttempt.isActive == True
    ).to_list()
    
    enriched = []
    for att in attempts:
        exam = await Exam.get(att.examId)
        if not exam:
            continue
            
        # For student role, check result published status
        if current_user.role == "student" and not exam.isResultPublished:
            continue
            
        att_dict = att.model_dump()
        att_dict["id"] = str(att.id)
        att_dict["examTitle"] = exam.title
        att_dict["examType"] = exam.type
        enriched.append(att_dict)
        
    return {"success": True, "data": enriched}

@router.get("/exam/{examId}/my")
async def get_my_exam_result(examId: str, current_user = Depends(get_current_user)):
    if current_user.role != "student":
        raise HTTPException(status_code=400, detail="Only students can fetch their own exam result")
        
    exam = await Exam.get(examId)
    if not exam or not exam.isActive:
        raise HTTPException(status_code=404, detail="Exam not found")
        
    if not exam.isResultPublished:
        raise HTTPException(status_code=403, detail="Results are not published yet")
        
    attempt = await ExamAttempt.find_one(
        ExamAttempt.examId == examId,
        ExamAttempt.studentId == str(current_user.id),
        ExamAttempt.submittedAt != None,
        ExamAttempt.isActive == True
    )
    if not attempt:
        raise HTTPException(status_code=404, detail="Exam attempt not found")
        
    att_dict = attempt.model_dump()
    att_dict["id"] = str(attempt.id)
    att_dict["examTitle"] = exam.title
    att_dict["examType"] = exam.type
    
    return {"success": True, "data": att_dict}
