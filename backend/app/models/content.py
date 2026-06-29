from typing import Optional
from app.models.base import BaseDocument

class Banner(BaseDocument):
    imageUrl: str
    title: Optional[str] = None
    order: int = 0

    class Settings(BaseDocument.Settings):
        name = "banners"

class FAQ(BaseDocument):
    question: str
    answer: str
    order: int = 0

    class Settings(BaseDocument.Settings):
        name = "faqs"

class AboutUs(BaseDocument):
    content: str

    class Settings(BaseDocument.Settings):
        name = "about_us"

class ContactInquiry(BaseDocument):
    name: str
    email: str
    phone: str
    message: str
    isRead: bool = False

    class Settings(BaseDocument.Settings):
        name = "contact_inquiries"
