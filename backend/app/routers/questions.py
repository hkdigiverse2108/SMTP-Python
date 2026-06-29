from fastapi import APIRouter, Depends, HTTPException, Query, status
from typing import Optional, List, Dict
from app.models.question import Question
from app.models.exam import Exam
from app.schemas.schemas import QuestionCreate, QuestionUpdate, ApiResponse
from app.utils.auth_deps import RoleChecker
from app.utils.pagination import get_paginated_list

router = APIRouter(prefix="/api/v1/questions", tags=["Questions"])

super_admin_only = RoleChecker(["super_admin"])

@router.get("")
async def list_questions(
    examId: Optional[str] = Query(None),
    subject: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1),
    search: Optional[str] = Query(None),
    all: bool = Query(False),
    current_user = Depends(super_admin_only)
):
    filters = []
    if examId:
        filters.append(Question.examId == examId)
    if subject:
        filters.append(Question.subject == subject)
        
    from beanie.operators import And
    query_filter = And(*filters) if len(filters) > 1 else (filters[0] if filters else None)

    res = await get_paginated_list(
        model=Question,
        page=page,
        limit=limit,
        search=search,
        search_fields=["questionText_en", "questionText_gu", "subject"],
        query_filter=query_filter,
        all_records=all
    )
    return res

@router.get("/{id}")
async def get_question(id: str, current_user = Depends(super_admin_only)):
    question = await Question.get(id)
    if not question or not question.isActive:
        raise HTTPException(status_code=404, detail="Question not found")
    return {"success": True, "data": question}

@router.post("", status_code=status.HTTP_201_CREATED)
async def create_question(body: QuestionCreate, current_user = Depends(super_admin_only)):
    # Verify exam exists
    exam = await Exam.get(body.examId)
    if not exam or not exam.isActive:
        raise HTTPException(status_code=404, detail="Exam not found")
        
    question = Question(
        examId=body.examId,
        subject=body.subject,
        categoryType=body.categoryType,
        questionText_en=body.questionText_en,
        questionText_gu=body.questionText_gu,
        options=body.options,
        correctOption=body.correctOption
    )
    await question.insert()
    return {"success": True, "data": question, "message": "Created"}

@router.put("/{id}")
async def update_question(id: str, body: QuestionUpdate, current_user = Depends(super_admin_only)):
    question = await Question.get(id)
    if not question or not question.isActive:
        raise HTTPException(status_code=404, detail="Question not found")
        
    update_data = body.model_dump(exclude_unset=True)
    for k, v in update_data.items():
        setattr(question, k, v)
        
    await question.save()
    return {"success": True, "data": question}

@router.delete("/{id}")
async def delete_question(id: str, current_user = Depends(super_admin_only)):
    question = await Question.get(id)
    if not question or not question.isActive:
        raise HTTPException(status_code=404, detail="Question not found")
        
    question.isActive = False
    await question.save()
    return {"success": True, "message": "Deleted successfully"}

@router.post("/bulk-upload", status_code=status.HTTP_201_CREATED)
async def bulk_upload(
    body: List[QuestionCreate],
    current_user = Depends(super_admin_only)
):
    if not body:
        raise HTTPException(status_code=400, detail="Empty list provided")
        
    questions_to_insert = []
    # Verify exam exists for the first question to check
    exam_id = body[0].examId
    exam = await Exam.get(exam_id)
    if not exam or not exam.isActive:
        raise HTTPException(status_code=404, detail=f"Exam with ID {exam_id} not found")

    for item in body:
        q = Question(
            examId=item.examId,
            subject=item.subject,
            categoryType=item.categoryType,
            questionText_en=item.questionText_en,
            questionText_gu=item.questionText_gu,
            options=item.options,
            correctOption=item.correctOption
        )
        questions_to_insert.append(q)
        
    # Bulk insert
    await Question.insert_many(questions_to_insert)
    
    return {"success": True, "message": f"Successfully uploaded {len(questions_to_insert)} questions"}
