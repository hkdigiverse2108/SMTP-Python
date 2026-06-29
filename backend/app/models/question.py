from typing import List, Dict, Optional
from beanie import PydanticObjectId
from app.models.base import BaseDocument

class Question(BaseDocument):
    examId: PydanticObjectId
    subject: str
    categoryType: str  # easy | medium | hard
    questionType: str = "mcq"
    questionText_en: str
    questionText_gu: Optional[str] = None
    options: List[Dict[str, str]]  # [{"key": "A", "text_en": "...", "text_gu": "..."}, ...]
    correctOption: str  # A | B | C | D

    class Settings(BaseDocument.Settings):
        name = "questions"
