from typing import Optional
from beanie import PydanticObjectId
from app.models.base import BaseDocument

class Payment(BaseDocument):
    studentId: PydanticObjectId
    examId: PydanticObjectId
    amount: float
    method: str  # online | cash
    status: str = "pending"  # pending | approved | rejected
    gatewayRef: Optional[str] = None
    approvedBy: Optional[str] = None  # Super Admin user ID who approved cash payment

    class Settings(BaseDocument.Settings):
        name = "payments"
