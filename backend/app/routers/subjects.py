from fastapi import APIRouter, Depends, HTTPException, Query, status
from typing import Optional
from app.models.subject import Subject
from app.schemas.schemas import SubjectCreate, SubjectUpdate, ApiResponse
from app.utils.auth_deps import RoleChecker
from app.utils.pagination import get_paginated_list

router = APIRouter(prefix="/api/v1/subjects", tags=["Subjects"])

# Roles
super_admin_only = RoleChecker(["super_admin"])
allowed_roles = RoleChecker(["super_admin", "school_admin"])

@router.get("")
async def list_subjects(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1),
    search: Optional[str] = Query(None),
    all: bool = Query(False),
    current_user = Depends(allowed_roles)
):
    res = await get_paginated_list(
        model=Subject,
        page=page,
        limit=limit,
        search=search,
        search_fields=["name"],
        all_records=all
    )
    return res

@router.get("/{id}")
async def get_subject(id: str, current_user = Depends(allowed_roles)):
    subj = await Subject.get(id)
    if not subj or not subj.isActive:
        raise HTTPException(status_code=404, detail="Subject not found")
    return {"success": True, "data": subj}

@router.post("", status_code=status.HTTP_201_CREATED)
async def create_subject(body: SubjectCreate, current_user = Depends(super_admin_only)):
    existing = await Subject.find_one(Subject.name == body.name, Subject.isActive == True)
    if existing:
         raise HTTPException(status_code=400, detail="Subject already exists")
    
    subj = Subject(name=body.name)
    await subj.insert()
    return {"success": True, "data": subj, "message": "Created"}

@router.put("/{id}")
async def update_subject(id: str, body: SubjectUpdate, current_user = Depends(super_admin_only)):
    subj = await Subject.get(id)
    if not subj or not subj.isActive:
        raise HTTPException(status_code=404, detail="Subject not found")
    
    existing = await Subject.find_one(Subject.name == body.name, Subject.isActive == True)
    if existing and str(existing.id) != id:
         raise HTTPException(status_code=400, detail="Subject already exists with this name")
         
    subj.name = body.name
    await subj.save()
    return {"success": True, "data": subj}

@router.delete("/{id}")
async def delete_subject(id: str, current_user = Depends(super_admin_only)):
    subj = await Subject.get(id)
    if not subj or not subj.isActive:
        raise HTTPException(status_code=404, detail="Subject not found")
    
    subj.isActive = False
    await subj.save()
    return {"success": True, "message": "Deleted successfully"}
