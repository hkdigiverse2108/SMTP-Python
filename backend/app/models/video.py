from typing import List, Dict, Optional
from beanie import PydanticObjectId
from app.models.base import BaseDocument

class Video(BaseDocument):
    title: str
    youtubeUrl: str
    description: Optional[str] = None
    checkpoints: List[Dict] = []  # [{"timeInSeconds": 100, "questions": [{"questionText": "...", "options": ["A", "B", "C", "D"], "correctOption": "A"}]}]

    class Settings(BaseDocument.Settings):
        name = "videos"

class VideoProgress(BaseDocument):
    videoId: PydanticObjectId
    studentId: PydanticObjectId
    watchedSeconds: float = 0.0
    isCompleted: bool = False

    class Settings(BaseDocument.Settings):
        name = "video_progress"
