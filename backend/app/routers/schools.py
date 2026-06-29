from fastapi import APIRouter, Depends, HTTPException, Query, status
from typing import Optional
from app.models.school import School
from app.schemas.schemas import SchoolCreate, SchoolUpdate, ApiResponse
from app.utils.auth_deps import RoleChecker
from app.utils.pagination import get_paginated_list

router = APIRouter(prefix="/api/v1/schools", tags=["Schools"])

# Dependencies
admin_only = RoleChecker(["super_admin"])

@router.get("")
async def list_schools(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1),
    search: Optional[str] = Query(None),
    all: bool = Query(False),
    current_user = Depends(admin_only)
):
    res = await get_paginated_list(
        model=School,
        page=page,
        limit=limit,
        search=search,
        search_fields=["name", "address"],
        all_records=all
    )
    return res

@router.get("/{id}")
async def get_school(id: str, current_user = Depends(admin_only)):
    school = await School.get(id)
    if not school or not school.isActive:
        raise HTTPException(status_code=404, detail="School not found")
    return {"success": True, "data": school}

@router.post("", status_code=status.HTTP_201_CREATED)
async def create_school(body: SchoolCreate, current_user = Depends(admin_only)):
    school = School(
        name=body.name,
        address=body.address,
        principalName=body.principalName,
        contactPrimary=body.contactPrimary,
        contactSecondary=body.contactSecondary
    )
    await school.insert()
    return {"success": True, "data": school, "message": "Created"}

@router.put("/{id}")
async def update_school(id: str, body: SchoolUpdate, current_user = Depends(admin_only)):
    school = await School.get(id)
    if not school or not school.isActive:
        raise HTTPException(status_code=404, detail="School not found")
    
    update_data = body.model_dump(exclude_unset=True)
    for k, v in update_data.items():
        setattr(school, k, v)
    
    await school.save()
    return {"success": True, "data": school}

@router.delete("/{id}")
async def delete_school(id: str, current_user = Depends(admin_only)):
    school = await School.get(id)
    if not school or not school.isActive:
        raise HTTPException(status_code=404, detail="School not found")
    
    school.isActive = False
    await school.save()
    return {"success": True, "message": "Deleted successfully"}
