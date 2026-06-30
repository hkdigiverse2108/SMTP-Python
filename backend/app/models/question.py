from typing import List, Dict, Optional
from beanie import PydanticObjectId
from app.models.base import BaseDocument

class Question(BaseDocument):
    examId: Optional[PydanticObjectId] = None
    subject: str
    categoryType: str  # easy | medium | hard
    questionType: str = "mcq"  # mcq | statement | pairs
    questionText_en: str
    questionText_gu: Optional[str] = None

    # For Statement-based questions (list of statements)
    statements: Optional[List[Dict[str, str]]] = None
    # [{"text_en": "Statement 1 description", "text_gu": "ગુજરાતી વર્ણન"}]

    # For Match-the-Pairs questions (Column L and Column R)
    matchColumnL: Optional[List[Dict[str, str]]] = None
    # [{"key": "1", "text_en": "Hydrogen", "text_gu": "હાઇડ્રોજન"}]
    matchColumnR: Optional[List[Dict[str, str]]] = None
    # [{"key": "P", "text_en": "H", "text_gu": "H"}]

    options: List[Dict[str, str]]  # [{"key": "A", "text_en": "1-P, 2-Q", "text_gu": "1-P, 2-Q"}, ...]
    correctOption: str  # A | B | C | D

    class Settings(BaseDocument.Settings):
        name = "questions"
