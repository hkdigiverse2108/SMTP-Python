from fastapi import APIRouter, Depends, HTTPException, Query, status
from typing import Optional
from app.models.content import Banner, FAQ, AboutUs, ContactInquiry
from app.schemas.schemas import BannerCreate, FAQCreate, AboutUsUpdate, ContactInquiryCreate, ApiResponse
from app.utils.auth_deps import RoleChecker
from app.utils.pagination import get_paginated_list

router = APIRouter(prefix="/api/v1/content", tags=["Website Content"])

super_admin_only = RoleChecker(["super_admin"])

# BANNERS
@router.get("/banners")
async def get_banners():
    banners = await Banner.find(Banner.isActive == True).sort("+order").to_list()
    return {"success": True, "data": banners}

@router.post("/banners", status_code=status.HTTP_201_CREATED)
async def add_banner(body: BannerCreate, current_user = Depends(super_admin_only)):
    banner = Banner(imageUrl=body.imageUrl, title=body.title, order=body.order)
    await banner.insert()
    return {"success": True, "data": banner}

@router.put("/banners/{id}")
async def update_banner(id: str, body: BannerCreate, current_user = Depends(super_admin_only)):
    banner = await Banner.get(id)
    if not banner or not banner.isActive:
        raise HTTPException(status_code=404, detail="Banner not found")
    banner.imageUrl = body.imageUrl
    banner.title = body.title
    banner.order = body.order
    await banner.save()
    return {"success": True, "data": banner}

@router.delete("/banners/{id}")
async def delete_banner(id: str, current_user = Depends(super_admin_only)):
    banner = await Banner.get(id)
    if not banner or not banner.isActive:
        raise HTTPException(status_code=404, detail="Banner not found")
    banner.isActive = False
    await banner.save()
    return {"success": True, "message": "Banner deleted"}

# FAQS
@router.get("/faqs")
async def get_faqs():
    faqs = await FAQ.find(FAQ.isActive == True).sort("+order").to_list()
    return {"success": True, "data": faqs}

@router.post("/faqs", status_code=status.HTTP_201_CREATED)
async def add_faq(body: FAQCreate, current_user = Depends(super_admin_only)):
    faq = FAQ(question=body.question, answer=body.answer, order=body.order)
    await faq.insert()
    return {"success": True, "data": faq}

@router.put("/faqs/{id}")
async def update_faq(id: str, body: FAQCreate, current_user = Depends(super_admin_only)):
    faq = await FAQ.get(id)
    if not faq or not faq.isActive:
        raise HTTPException(status_code=404, detail="FAQ not found")
    faq.question = body.question
    faq.answer = body.answer
    faq.order = body.order
    await faq.save()
    return {"success": True, "data": faq}

@router.delete("/faqs/{id}")
async def delete_faq(id: str, current_user = Depends(super_admin_only)):
    faq = await FAQ.get(id)
    if not faq or not faq.isActive:
        raise HTTPException(status_code=404, detail="FAQ not found")
    faq.isActive = False
    await faq.save()
    return {"success": True, "message": "FAQ deleted"}

# ABOUT US
@router.get("/about")
async def get_about_us():
    about = await AboutUs.find_one(AboutUs.isActive == True)
    if not about:
        # Return default empty
        return {"success": True, "data": {"content": "Welcome to our Competitive Exam Platform."}}
    return {"success": True, "data": about}

@router.put("/about")
async def update_about_us(body: AboutUsUpdate, current_user = Depends(super_admin_only)):
    about = await AboutUs.find_one(AboutUs.isActive == True)
    if not about:
        about = AboutUs(content=body.content)
        await about.insert()
    else:
        about.content = body.content
        await about.save()
    return {"success": True, "data": about}

# CONTACT INQUIRIES
@router.post("/contact", status_code=status.HTTP_201_CREATED)
async def submit_contact(body: ContactInquiryCreate):
    inquiry = ContactInquiry(
        name=body.name,
        email=str(body.email),
        phone=body.phone,
        message=body.message
    )
    await inquiry.insert()
    return {"success": True, "message": "Inquiry submitted successfully"}

@router.get("/contact")
async def list_inquiries(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1),
    isRead: Optional[bool] = Query(None),
    current_user = Depends(super_admin_only)
):
    query_filter = None
    if isRead is not None:
        query_filter = ContactInquiry.isRead == isRead
        
    res = await get_paginated_list(
        model=ContactInquiry,
        page=page,
        limit=limit,
        search_fields=["name", "email", "message"],
        query_filter=query_filter
    )
    return res

@router.put("/contact/{id}/read")
async def mark_inquiry_read(id: str, current_user = Depends(super_admin_only)):
    inquiry = await ContactInquiry.get(id)
    if not inquiry or not inquiry.isActive:
        raise HTTPException(status_code=404, detail="Inquiry not found")
    inquiry.isRead = True
    await inquiry.save()
    return {"success": True, "data": inquiry}
