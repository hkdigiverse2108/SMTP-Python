import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from '@/store/auth';

// Layouts
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { SchoolLayout } from '@/components/layout/SchoolLayout';
import { StudentLayout } from '@/components/layout/StudentLayout';

// Public Pages
import { Home } from '@/pages/public/Home';
import { About } from '@/pages/public/About';
import { FAQ } from '@/pages/public/FAQ';
import { Contact } from '@/pages/public/Contact';
import { Login } from '@/pages/public/Login';
import { StudentLogin } from '@/pages/public/StudentLogin';

// Super Admin Pages
import { Dashboard as AdminDashboard } from '@/pages/admin/Dashboard';
import { Schools as AdminSchools } from '@/pages/admin/Schools';
import { Users as AdminUsers } from '@/pages/admin/Users';
import { Students as AdminStudents } from '@/pages/admin/Students';
import { Exams as AdminExams } from '@/pages/admin/Exams';
import { Questions as AdminQuestions } from '@/pages/admin/Questions';
import { Payments as AdminPayments } from '@/pages/admin/Payments';
import { Videos as AdminVideos } from '@/pages/admin/Videos';
import { Content as AdminContent } from '@/pages/admin/Content';
import { Results as AdminResults } from '@/pages/admin/Results';
import { Subjects as AdminSubjects } from '@/pages/admin/Subjects';
import { QuestionsOverview as AdminQuestionsOverview } from '@/pages/admin/QuestionsOverview';
import { QuestionForm as AdminQuestionForm } from '@/pages/admin/QuestionForm';

// School Admin Pages
import { SchoolDashboard } from '@/pages/school/Dashboard';
import { SchoolStudents } from '@/pages/school/Students';
import { SchoolResults } from '@/pages/school/Results';

// Student Pages
import { StudentHome } from '@/pages/student/Home';
import { StudentVideos } from '@/pages/student/Videos';
import { StudentWatchVideo } from '@/pages/student/Watch';
import { StudentProfile } from '@/pages/student/Profile';
import { StudentAttemptExam } from '@/pages/student/Attempt';

const queryClient = new QueryClient();

function App() {
  const initialize = useAuthStore((state) => state.initialize);

  useEffect(() => {
    initialize();
  }, [initialize]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Public Website Routes */}
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<StudentLogin />} />
          <Route path="/adminlogin" element={<Login />} />

          {/* Super Admin Protected Pages */}
          <Route element={<ProtectedRoute allowedRoles={['super_admin']} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="schools" element={<AdminSchools />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="students" element={<AdminStudents />} />
              <Route path="exams" element={<AdminExams />} />
              <Route path="exams/:examId/questions" element={<AdminQuestions />} />
              <Route path="questions" element={<AdminQuestionsOverview />} />
              <Route path="questions/new" element={<AdminQuestionForm />} />
              <Route path="questions/:id/edit" element={<AdminQuestionForm />} />
              <Route path="subjects" element={<AdminSubjects />} />
              <Route path="results" element={<AdminResults />} />
              <Route path="payments" element={<AdminPayments />} />
              <Route path="videos" element={<AdminVideos />} />
              <Route path="content" element={<Navigate to="/admin/content/banners" replace />} />
              <Route path="content/banners" element={<AdminContent />} />
              <Route path="content/faqs" element={<AdminContent />} />
              <Route path="content/about" element={<AdminContent />} />
              <Route path="content/inquiries" element={<AdminContent />} />
            </Route>
          </Route>

          {/* School Admin Protected Pages */}
          <Route element={<ProtectedRoute allowedRoles={['school_admin']} />}>
            <Route path="/school" element={<SchoolLayout />}>
              <Route index element={<Navigate to="/school/dashboard" replace />} />
              <Route path="dashboard" element={<SchoolDashboard />} />
              <Route path="students" element={<SchoolStudents />} />
              <Route path="results" element={<SchoolResults />} />
            </Route>
          </Route>

          {/* Student Protected Pages */}
          <Route element={<ProtectedRoute allowedRoles={['student']} />}>
            <Route path="/student" element={<StudentLayout />}>
              <Route index element={<Navigate to="/student/home" replace />} />
              <Route path="home" element={<StudentHome />} />
              <Route path="videos" element={<StudentVideos />} />
              <Route path="videos/:id" element={<StudentWatchVideo />} />
              <Route path="profile" element={<StudentProfile />} />
              <Route path="exam/:examId" element={<StudentAttemptExam />} />
            </Route>
          </Route>

          {/* Unauthenticated / Unauthorized fallbacks */}
          <Route path="/unauthorized" element={
            <div className="flex flex-col items-center justify-center min-h-screen text-slate-700 bg-slate-50">
              <h1 className="text-4xl font-extrabold mb-2">403</h1>
              <p className="mb-4 font-semibold">You do not have permission to view this page.</p>
              <Link to="/" className="text-primary font-bold hover:underline">Go to Home</Link>
            </div>
          } />
          
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
