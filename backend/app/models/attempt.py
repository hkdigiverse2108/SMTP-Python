from typing import List, Dict, Optional
from datetime import datetime
from beanie import PydanticObjectId
from app.models.base import BaseDocument

class ExamAttempt(BaseDocument):
    examId: PydanticObjectId
    studentId: PydanticObjectId
    questionIds: Optional[List[str]] = None
    answers: List[Dict[str, str]]  # [{"questionId": "...", "selectedOption": "A"}]
    score: float = 0.0
    timeTaken: int = 0  # in seconds
    submittedAt: Optional[datetime] = None

    class Settings(BaseDocument.Settings):
        name = "exam_attempts"
