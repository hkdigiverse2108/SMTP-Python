from motor.motor_asyncio import AsyncIOMotorClient
from beanie import init_beanie
from app.config import settings
from app.models.user import User
from app.models.school import School
from app.models.exam import Exam
from app.models.question import Question
from app.models.attempt import ExamAttempt
from app.models.payment import Payment
from app.models.video import Video, VideoProgress
from app.models.content import Banner, FAQ, AboutUs, ContactInquiry
from app.models.subject import Subject

async def init_db():
    client = AsyncIOMotorClient(settings.MONGODB_URI)
    await init_beanie(
        database=client[settings.DB_NAME],
        document_models=[
            User,
            School,
            Exam,
            Question,
            ExamAttempt,
            Payment,
            Video,
            VideoProgress,
            Banner,
            FAQ,
            AboutUs,
            ContactInquiry,
            Subject
        ]
    )
