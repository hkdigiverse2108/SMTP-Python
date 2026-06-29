from typing import Optional
from app.models.base import BaseDocument

class School(BaseDocument):
    name: str
    address: str
    principalName: Optional[str] = None
    contactPrimary: str
    contactSecondary: Optional[str] = None

    class Settings(BaseDocument.Settings):
        name = "schools"
