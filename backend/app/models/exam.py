from datetime import datetime
from typing import Optional, Dict
from app.models.base import BaseDocument

class Exam(BaseDocument):
    title: str
    type: str  # mock | main
    fee: float = 0.0
    startDate: datetime
    endDate: datetime
    totalQuestions: int
    positiveMark: float = 1.0
    negativeMark: float = 0.0
    language: str = "en"  # en | gu | both
    isResultPublished: bool = False
    subjectDistribution: Optional[Dict[str, int]] = None  # e.g., {"Maths": 40, "Science": 30, "English": 30}

    class Settings(BaseDocument.Settings):
        name = "exams"
