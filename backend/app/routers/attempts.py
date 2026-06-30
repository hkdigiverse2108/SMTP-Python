from fastapi import APIRouter, Depends, HTTPException, Query, status
from typing import Optional, List, Dict
import random
from datetime import datetime
from app.models.attempt import ExamAttempt
from app.models.exam import Exam
from app.models.question import Question
from app.models.payment import Payment
from app.models.user import User
from app.models.school import School
from app.schemas.schemas import AttemptStart, AttemptSubmit
from app.schemas.auth import ApiResponse
from app.utils.auth_deps import get_current_user, RoleChecker

router = APIRouter(prefix="/api/v1/attempts", tags=["Attempts"])

allowed_roles = RoleChecker(["super_admin", "school_admin"])

@router.post("/start", response_model=ApiResponse)
async def start_attempt(body: AttemptStart, current_user = Depends(get_current_user)):
    if current_user.role != "student":
        raise HTTPException(status_code=400, detail="Only students can start exam attempts")
        
    exam = await Exam.get(body.examId)
    if not exam or not exam.isActive:
        raise HTTPException(status_code=404, detail="Exam not found")
        
    # Check if payment is required and approved
    if exam.fee > 0:
        payment = await Payment.find_one(
            Payment.studentId == str(current_user.id),
            Payment.examId == str(exam.id),
            Payment.status == "approved",
            Payment.isActive == True
        )
        if not payment:
            raise HTTPException(status_code=403, detail="Payment required to attempt this exam")
            
    # Check if student already attempted this exam
    existing = await ExamAttempt.find_one(
        ExamAttempt.studentId == str(current_user.id),
        ExamAttempt.examId == str(exam.id),
        ExamAttempt.isActive == True
    )
    if existing:
        return {
            "success": True,
            "data": {
                "attemptId": str(existing.id),
                "alreadySubmitted": existing.submittedAt is not None
            },
            "message": "Attempt already started"
        }
        
    # Create new attempt
    attempt = ExamAttempt(
        examId=str(exam.id),
        studentId=str(current_user.id),
        answers=[],
        score=0.0,
        timeTaken=0
    )
    await attempt.insert()
    
    return {
        "success": True,
        "data": {
            "attemptId": str(attempt.id),
            "alreadySubmitted": False
        }
    }

@router.get("/questions/{attempt_id}")
async def get_attempt_questions(attempt_id: str, current_user = Depends(get_current_user)):
    attempt = await ExamAttempt.get(attempt_id)
    if not attempt or not attempt.isActive:
        raise HTTPException(status_code=404, detail="Attempt not found")
        
    if str(current_user.id) != attempt.studentId:
        raise HTTPException(status_code=403, detail="Forbidden")
        
    if attempt.submittedAt:
        raise HTTPException(status_code=400, detail="Attempt is already submitted")
    
    # Fetch exam configuration
    exam = await Exam.get(attempt.examId)
    if not exam or not exam.isActive:
        raise HTTPException(status_code=404, detail="Exam not found")
        
    selected_questions: List[Question] = []
    
    if attempt.questionIds and len(attempt.questionIds) > 0:
        from beanie import PydanticObjectId
        q_ids = [PydanticObjectId(qid) for qid in attempt.questionIds]
        db_questions = await Question.find(Question.id.in_(q_ids), Question.isActive == True).to_list()
        q_map = {str(q.id): q for q in db_questions}
        selected_questions = [q_map[qid] for qid in attempt.questionIds if qid in q_map]
    else:
        if exam.subjectDistribution:
            subjects_needed = list(exam.subjectDistribution.keys())
            all_questions = await Question.find(Question.subject.in_(subjects_needed), Question.isActive == True).to_list()
        else:
            all_questions = await Question.find(Question.isActive == True).to_list()
            
        questions_by_subject: Dict[str, List[Question]] = {}
        for q in all_questions:
            questions_by_subject.setdefault(q.subject, []).append(q)
            
        if exam.subjectDistribution:
            for subject, allocated_count in exam.subjectDistribution.items():
                pool = questions_by_subject.get(subject, [])
                if len(pool) <= allocated_count:
                    selected_questions.extend(pool)
                    questions_by_subject[subject] = []
                else:
                    sampled = random.sample(pool, allocated_count)
                    selected_questions.extend(sampled)
                    sampled_set = set(id(q) for q in sampled)
                    questions_by_subject[subject] = [q for q in pool if id(q) not in sampled_set]
            
            deficit = exam.totalQuestions - len(selected_questions)
            if deficit > 0:
                fallback_pool = []
                for pool in questions_by_subject.values():
                    fallback_pool.extend(pool)
                random.shuffle(fallback_pool)
                selected_questions.extend(fallback_pool[:deficit])
        else:
            random.shuffle(all_questions)
            selected_questions = all_questions[:exam.totalQuestions]
            
        random.shuffle(selected_questions)
        attempt.questionIds = [str(q.id) for q in selected_questions]
        await attempt.save()
    
    # Sanitize questions (remove correctOption before sending to client)
    sanitized_questions = []
    for q in selected_questions:
        q_dict = q.model_dump()
        q_dict["id"] = str(q.id)
        q_dict.pop("correctOption", None)  # Remove correct option!
        sanitized_questions.append(q_dict)
        
    return {"success": True, "data": sanitized_questions}

@router.post("/{id}/submit", response_model=ApiResponse)
async def submit_attempt(id: str, body: AttemptSubmit, current_user = Depends(get_current_user)):
    attempt = await ExamAttempt.get(id)
    if not attempt or not attempt.isActive:
        raise HTTPException(status_code=404, detail="Attempt not found")
        
    if str(current_user.id) != attempt.studentId:
        raise HTTPException(status_code=403, detail="Forbidden")
        
    if attempt.submittedAt:
        raise HTTPException(status_code=400, detail="Attempt already submitted")
        
    exam = await Exam.get(attempt.examId)
    if not exam or not exam.isActive:
        raise HTTPException(status_code=404, detail="Exam not found")
        
    # Fetch all questions that were generated or answered in this attempt
    from beanie import PydanticObjectId
    if attempt.questionIds:
        q_ids = [PydanticObjectId(qid) for qid in attempt.questionIds]
    else:
        q_ids = [PydanticObjectId(ans["questionId"]) for ans in body.answers if ans.get("questionId")]
    questions = await Question.find(Question.id.in_(q_ids), Question.isActive == True).to_list()
    questions_map = {str(q.id): q for q in questions}
    
    score = 0.0
    # body.answers is [{"questionId": "...", "selectedOption": "A"}]
    for ans in body.answers:
        q_id = ans.get("questionId")
        sel_opt = ans.get("selectedOption")
        if not q_id or not sel_opt:
            continue
            
        question = questions_map.get(q_id)
        if not question:
            continue
            
        if question.correctOption == sel_opt:
            score += exam.positiveMark
        else:
            score -= exam.negativeMark
            
    attempt.answers = body.answers
    attempt.score = score
    attempt.timeTaken = body.timeTaken
    attempt.submittedAt = datetime.utcnow()
    
    await attempt.save()
    
    return {
        "success": True,
        "data": {
            "score": score,
            "submittedAt": attempt.submittedAt
        },
        "message": "Exam submitted successfully"
    }

@router.get("/my")
async def get_my_attempts(current_user = Depends(get_current_user)):
    if current_user.role != "student":
        raise HTTPException(status_code=400, detail="Only students can fetch their attempts")
        
    attempts = await ExamAttempt.find(ExamAttempt.studentId == str(current_user.id), ExamAttempt.isActive == True).to_list()
    
    # Enrich with exam info
    enriched = []
    for att in attempts:
        exam = await Exam.get(att.examId)
        if not exam:
            continue
        att_dict = att.model_dump()
        att_dict["id"] = str(att.id)
        att_dict["exam"] = exam.model_dump()
        att_dict["exam"]["id"] = str(exam.id)
        enriched.append(att_dict)
        
    return {"success": True, "data": enriched}

@router.get("")
async def list_attempts(
    examId: Optional[str] = Query(None),
    schoolId: Optional[str] = Query(None),
    current_user = Depends(allowed_roles)
):
    # School Admin constraint
    if current_user.role == "school_admin":
        schoolId = current_user.schoolId
        
    filters = [ExamAttempt.isActive == True]
    if examId:
        filters.append(ExamAttempt.examId == examId)
        
    from beanie.operators import And
    query_filter = And(*filters) if len(filters) > 1 else filters[0]
    
    attempts = await ExamAttempt.find(query_filter).to_list()
    
    # Filter attempts by school if schoolId is specified
    enriched = []
    for att in attempts:
        student = await User.get(att.studentId)
        if not student:
            continue
            
        if schoolId and student.schoolId != schoolId:
            continue
            
        exam = await Exam.get(att.examId)
        school = await School.get(student.schoolId)
        
        att_dict = att.model_dump()
        att_dict["id"] = str(att.id)
        att_dict["studentName"] = student.name
        att_dict["studentStandard"] = student.standard
        att_dict["studentDivision"] = student.division
        att_dict["studentRollNo"] = student.rollNo
        att_dict["examTitle"] = exam.title if exam else "Unknown Exam"
        att_dict["schoolName"] = school.name if school else "Unknown School"
        
        enriched.append(att_dict)
        
    return {"success": True, "data": enriched}

@router.get("/{id}")
async def get_attempt(id: str, current_user = Depends(get_current_user)):
    attempt = await ExamAttempt.get(id)
    if not attempt or not attempt.isActive:
        raise HTTPException(status_code=404, detail="Attempt not found")
        
    if current_user.role == "student" and str(current_user.id) != attempt.studentId:
        raise HTTPException(status_code=403, detail="Forbidden")
        
    if current_user.role == "school_admin":
        student = await User.get(attempt.studentId)
        if not student or student.schoolId != current_user.schoolId:
            raise HTTPException(status_code=403, detail="Forbidden")
            
    exam = await Exam.get(attempt.examId)
    # Fetch questions to show correctness (only if result is published or admin is viewing)
    questions_data = []
    if current_user.role != "student" or (exam and exam.isResultPublished):
        from beanie import PydanticObjectId
        if attempt.questionIds:
            q_ids = [PydanticObjectId(qid) for qid in attempt.questionIds]
        else:
            q_ids = [PydanticObjectId(ans["questionId"]) for ans in attempt.answers if ans.get("questionId")]
        questions = await Question.find(Question.id.in_(q_ids), Question.isActive == True).to_list()
        questions_map = {str(q.id): q.model_dump() for q in questions}
        
        ordered_ids = attempt.questionIds if attempt.questionIds else [str(qid) for qid in q_ids]
        for q_id in ordered_ids:
            if q_id in questions_map:
                q = questions_map[q_id]
                q["id"] = q_id
                questions_data.append(q)
            
    att_dict = attempt.model_dump()
    att_dict["id"] = str(attempt.id)
    att_dict["exam"] = exam.model_dump() if exam else None
    if exam:
        att_dict["exam"]["id"] = str(exam.id)
    att_dict["questions"] = questions_data
    
    return {"success": True, "data": att_dict}
