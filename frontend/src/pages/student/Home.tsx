import React, { useEffect, useState } from 'react';
import { getList, create } from '@/api/common';
import { useAuthStore } from '@/store/auth';
import { PageHeader } from '@/components/common/PageHeader';
import { Loader } from '@/components/common/Loader';
import { Badge } from '@/components/common/Badge';
import { FileText, PlayCircle, Trophy, DollarSign } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast, Toaster } from 'sonner';
import dayjs from 'dayjs';

interface ExamCard {
  id: string;
  title: string;
  type: string;
  fee: number;
  startDate: string;
  endDate: string;
  totalQuestions: number;
  paymentStatus: 'unpaid' | 'pending' | 'approved';
  alreadyAttempted?: boolean;
  language: string;
}

export function StudentHome() {
  const { user } = useAuthStore();
  const [exams, setExams] = useState<ExamCard[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchActiveExams();
  }, []);

  const fetchActiveExams = () => {
    getList('/exams/active')
      .then((res) => {
        setExams(res.data.data);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  const handlePay = async (exam: ExamCard) => {
    try {
      const res = await create('/payments/initiate', {
        examId: exam.id,
        amount: exam.fee,
        method: 'online'
      });
      const gatewayUrl = res.data.data.gatewayUrl;
      // Redirect to mock payment page
      window.open(gatewayUrl, '_blank');
      toast.info('Opening payment gateway... Refresh this page after completing payment.');
      // Periodically refresh in 10s
      setTimeout(fetchActiveExams, 10000);
    } catch (e) {
      toast.error('Failed to initiate payment');
    }
  };

  const handleStartExam = (examId: string) => {
    navigate(`/student/exam/${examId}`);
  };

  return (
    <div className="space-y-8 text-left">
      <Toaster position="top-right" richColors />
      <PageHeader
        title={`Hello, ${user?.name}`}
        subtitle={`Standard: ${user?.standard} | Division: ${user?.division} | Roll No: ${user?.rollNo}`}
      />

      {/* Active Exams Section */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 flex items-center">
          <FileText className="h-5 w-5 mr-2 text-primary" /> Active/Upcoming Exams
        </h2>

        {loading ? (
          <Loader />
        ) : exams.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {exams.map((exam) => {
              const isLocked = exam.fee > 0 && exam.paymentStatus !== 'approved';
              const canAttempt = !isLocked && !exam.alreadyAttempted;

              return (
                <div
                  key={exam.id}
                  className="bg-white rounded-2xl border border-slate-100 p-6 flex flex-col justify-between shadow-xs hover:shadow-md transition"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <Badge label={exam.type.toUpperCase()} variant={exam.type === 'main' ? 'primary' : 'info'} />
                      <span className="text-sm font-bold text-slate-800">
                        {exam.fee === 0 ? 'Free' : `₹${exam.fee}`}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 mb-2">{exam.title}</h3>
                    <p className="text-xs text-slate-400 font-semibold mb-4">
                      Ends: {dayjs(exam.endDate).format('DD MMM, hh:mm A')}
                    </p>

                    <div className="grid grid-cols-2 gap-2 text-xs text-slate-500 mb-6 font-semibold">
                      <div>Questions: <span className="text-slate-950 font-bold">{exam.totalQuestions}</span></div>
                      <div>Language: <span className="text-slate-950 font-bold">{exam.language.toUpperCase()}</span></div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {exam.paymentStatus === 'unpaid' && exam.fee > 0 && (
                      <button
                        onClick={() => handlePay(exam)}
                        className="w-full inline-flex items-center justify-center rounded-lg bg-emerald-600 py-2 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 transition"
                      >
                        <DollarSign className="h-4 w-4 mr-1" /> Pay Now
                      </button>
                    )}

                    {exam.paymentStatus === 'pending' && (
                      <button
                        disabled
                        className="w-full inline-flex items-center justify-center rounded-lg bg-amber-50 text-amber-700 border border-amber-200 py-2 text-sm font-semibold cursor-not-allowed"
                      >
                        Verification Pending
                      </button>
                    )}

                    {(!isLocked || exam.fee === 0) && (
                      <button
                        onClick={() => handleStartExam(exam.id)}
                        className="w-full inline-flex items-center justify-center rounded-lg bg-primary py-2 text-sm font-semibold text-white shadow-xs hover:bg-primary-mid transition"
                      >
                        Start Assessment
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-100 p-8 text-center shadow-xs">
            <p className="text-slate-500 text-sm">No active exams available at the moment.</p>
          </div>
        )}
      </section>

      {/* Videos Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 flex items-center">
            <PlayCircle className="h-5 w-5 mr-2 text-primary" /> Learning Videos
          </h2>
          <button
            onClick={() => navigate('/student/videos')}
            className="text-xs font-bold text-primary hover:underline"
          >
            View All Lectures
          </button>
        </div>
      </section>
    </div>
  );
}
