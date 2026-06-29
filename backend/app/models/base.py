from beanie import Document
from datetime import datetime
from pydantic import Field

class BaseDocument(Document):
    isActive: bool = True
    createdAt: datetime = Field(default_factory=datetime.utcnow)
    updatedAt: datetime = Field(default_factory=datetime.utcnow)
    
    async def delete(self, *args, **kwargs):
        self.isActive = False
        return await self.save(*args, **kwargs)
    
    class Settings:
        use_revision = False  # versionKey: false equivalent in Beanie
        use_enum_values = True
