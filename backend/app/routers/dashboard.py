from fastapi import APIRouter, Depends, HTTPException
from app.models.user import User
from app.models.school import School
from app.models.payment import Payment
from app.models.attempt import ExamAttempt
from app.models.exam import Exam
from app.utils.auth_deps import RoleChecker

router = APIRouter(prefix="/api/v1/dashboard", tags=["Dashboard"])

super_admin_only = RoleChecker(["super_admin"])
school_admin_only = RoleChecker(["school_admin"])

@router.get("/super-admin")
async def get_super_admin_dashboard(current_user = Depends(super_admin_only)):
    # 1. Total Revenue (approved payments)
    approved_payments = await Payment.find(Payment.status == "approved", Payment.isActive == True).to_list()
    total_revenue = sum(p.amount for p in approved_payments)
    
    # 2. Counts
    total_schools = await School.find(School.isActive == True).count()
    total_students = await User.find(User.role == "student", User.isActive == True).count()
    total_exams = await Exam.find(Exam.isActive == True).count()
    
    # 3. Payment status breakdown
    pending_payments = await Payment.find(Payment.status == "pending", Payment.isActive == True).count()
    approved_count = len(approved_payments)
    rejected_count = await Payment.find(Payment.status == "rejected", Payment.isActive == True).count()
    
    # 4. School-wise counts
    schools = await School.find(School.isActive == True).to_list()
    school_stats = []
    for sch in schools:
        student_count = await User.find(User.schoolId == str(sch.id), User.role == "student", User.isActive == True).count()
        school_stats.append({
            "schoolId": str(sch.id),
            "name": sch.name,
            "studentsCount": student_count
        })
        
    return {
        "success": True,
        "data": {
            "totalRevenue": total_revenue,
            "totalSchools": total_schools,
            "totalStudents": total_students,
            "totalExams": total_exams,
            "paymentsBreakdown": {
                "pending": pending_payments,
                "approved": approved_count,
                "rejected": rejected_count
            },
            "schools": school_stats
        }
    }

@router.get("/school-admin")
async def get_school_admin_dashboard(current_user = Depends(school_admin_only)):
    school_id = current_user.schoolId
    if not school_id:
        raise HTTPException(status_code=400, detail="User is not associated with any school")
        
    school = await School.get(school_id)
    school_name = school.name if school else "Unknown School"
    
    # 1. Student count of own school
    students = await User.find(User.schoolId == school_id, User.role == "student", User.isActive == True).to_list()
    student_ids = [str(s.id) for s in students]
    total_students = len(students)
    
    # 2. Paid / Unpaid summary for the school
    from beanie.operators import In
    payments = await Payment.find(In(Payment.studentId, student_ids), Payment.isActive == True).to_list()
    
    approved_payments = [p for p in payments if p.status == "approved"]
    total_revenue = sum(p.amount for p in approved_payments)
    
    paid_students_count = len(set(p.studentId for p in approved_payments))
    unpaid_students_count = total_students - paid_students_count
    
    # 3. Attempts count
    attempts_count = await ExamAttempt.find(In(ExamAttempt.studentId, student_ids), ExamAttempt.isActive == True).count()
    
    return {
        "success": True,
        "data": {
            "schoolId": school_id,
            "schoolName": school_name,
            "totalStudents": total_students,
            "totalRevenue": total_revenue,
            "paidStudents": paid_students_count,
            "unpaidStudents": unpaid_students_count,
            "totalAttempts": attempts_count
        }
    }
