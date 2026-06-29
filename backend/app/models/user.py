from typing import Optional
from pydantic import Field
from beanie import PydanticObjectId
from app.models.base import BaseDocument

class User(BaseDocument):
    name: str
    mobile: str
    passwordHash: Optional[str] = None
    email: Optional[str] = None
    dob: Optional[str] = None
    otr: Optional[str] = None
    role: str  # super_admin, school_admin, student
    schoolId: Optional[PydanticObjectId] = None
    standard: Optional[str] = None
    division: Optional[str] = None
    rollNo: Optional[str] = None
    passwordText: Optional[str] = None

    class Settings(BaseDocument.Settings):
        name = "users"
