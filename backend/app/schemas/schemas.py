from pydantic import BaseModel, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime

# Common Pagination Response
class PaginatedResponse(BaseModel):
    data: List[Any]
    total: int
    page: int
    limit: int
    totalPages: int
    hasNext: bool
    hasPrev: bool

# School Schemas
class SchoolCreate(BaseModel):
    name: str
    address: str
    principalName: Optional[str] = None
    contactPrimary: str
    contactSecondary: Optional[str] = None

class SchoolUpdate(BaseModel):
    name: Optional[str] = None
    address: Optional[str] = None
    principalName: Optional[str] = None
    contactPrimary: Optional[str] = None
    contactSecondary: Optional[str] = None

# User Management Schemas (School Admins)
class UserCreate(BaseModel):
    name: str
    mobile: str
    email: Optional[EmailStr] = None
    schoolId: str
    password: Optional[str] = None

class UserUpdate(BaseModel):
    name: Optional[str] = None
    mobile: Optional[str] = None
    email: Optional[EmailStr] = None
    schoolId: Optional[str] = None

# Student Schemas
class StudentCreate(BaseModel):
    name: str
    mobile: str
    email: Optional[EmailStr] = None
    dob: str  # DD/MM/YYYY
    schoolId: str
    standard: str
    division: str
    rollNo: str

class StudentUpdate(BaseModel):
    name: Optional[str] = None
    mobile: Optional[str] = None
    email: Optional[EmailStr] = None
    dob: Optional[str] = None
    schoolId: Optional[str] = None
    standard: Optional[str] = None
    division: Optional[str] = None
    rollNo: Optional[str] = None

# Exam Schemas
class ExamCreate(BaseModel):
    title: str
    type: str  # mock | main
    fee: float = 0.0
    startDate: datetime
    endDate: datetime
    totalQuestions: int
    positiveMark: float = 1.0
    negativeMark: float = 0.0
    language: str = "en"  # en | gu | both
    subjectDistribution: Optional[Dict[str, int]] = None

class ExamUpdate(BaseModel):
    title: Optional[str] = None
    type: Optional[str] = None
    fee: Optional[float] = None
    startDate: Optional[datetime] = None
    endDate: Optional[datetime] = None
    totalQuestions: Optional[int] = None
    positiveMark: Optional[float] = None
    negativeMark: Optional[float] = None
    language: Optional[str] = None
    subjectDistribution: Optional[Dict[str, int]] = None

# Question Schemas
class QuestionCreate(BaseModel):
    examId: Optional[str] = None
    subject: str
    categoryType: str  # easy | medium | hard
    questionType: str = "mcq"  # mcq | statement | pairs
    questionText_en: str
    questionText_gu: Optional[str] = None
    statements: Optional[List[Dict[str, str]]] = None
    matchColumnL: Optional[List[Dict[str, str]]] = None
    matchColumnR: Optional[List[Dict[str, str]]] = None
    options: List[Dict[str, str]]  # [{"key": "A", "text_en": "...", "text_gu": "..."}]
    correctOption: str  # A | B | C | D

class QuestionUpdate(BaseModel):
    examId: Optional[str] = None
    subject: Optional[str] = None
    categoryType: Optional[str] = None
    questionType: Optional[str] = None
    questionText_en: Optional[str] = None
    questionText_gu: Optional[str] = None
    statements: Optional[List[Dict[str, str]]] = None
    matchColumnL: Optional[List[Dict[str, str]]] = None
    matchColumnR: Optional[List[Dict[str, str]]] = None
    options: Optional[List[Dict[str, str]]] = None
    correctOption: Optional[str] = None

# Video Schemas
class VideoCreate(BaseModel):
    title: str
    youtubeUrl: str
    description: Optional[str] = None
    checkpoints: List[Dict] = []

class VideoUpdate(BaseModel):
    title: Optional[str] = None
    youtubeUrl: Optional[str] = None
    description: Optional[str] = None
    checkpoints: Optional[List[Dict]] = None

# Video Progress Schemas
class VideoProgressUpdate(BaseModel):
    watchedSeconds: float
    isCompleted: bool = False

# Payment Schemas
class PaymentInitiate(BaseModel):
    examId: str
    amount: float
    method: str = "online"

class PaymentApproval(BaseModel):
    approved: bool
    status: str = "approved"  # approved | rejected

# Exam Attempt Schemas
class AttemptStart(BaseModel):
    examId: str

class AttemptSubmit(BaseModel):
    answers: List[Dict[str, str]]  # [{"questionId": "...", "selectedOption": "A"}]
    timeTaken: int

# Website Content Schemas
class BannerCreate(BaseModel):
    imageUrl: str
    title: Optional[str] = None
    order: int = 0

class FAQCreate(BaseModel):
    question: str
    answer: str
    order: int = 0

class AboutUsUpdate(BaseModel):
    content: str

class ContactInquiryCreate(BaseModel):
    name: str
    email: EmailStr
    phone: str
    message: str

class ApiResponse(BaseModel):
    success: bool
    data: Optional[Any] = None
    message: Optional[str] = None

# Subject Schemas
class SubjectCreate(BaseModel):
    name: str

class SubjectUpdate(BaseModel):
    name: str


