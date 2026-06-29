import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getById, create, getList } from '@/api/common';
import { PageHeader } from '@/components/common/PageHeader';
import { Loader } from '@/components/common/Loader';
import { ArrowLeft, Clock, Award, ShieldAlert, CheckCircle, ChevronRight, ChevronLeft } from 'lucide-react';
import { toast, Toaster } from 'sonner';

interface ExamDetails {
  id: string;
  title: string;
  type: string;
  fee: number;
  totalQuestions: number;
  positiveMark: number;
  negativeMark: number;
  language: string;
}

interface QuestionItem {
  id: string;
  subject: string;
  questionText_en: string;
  questionText_gu?: string;
  options: { key: string; text_en: string; text_gu?: string }[];
}

export function StudentAttemptExam() {
  const { examId } = useParams<{ examId: string }>();
  const navigate = useNavigate();

  const [exam, setExam] = useState<ExamDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState<'instructions' | 'taking' | 'submitted'>('instructions');

  // Exam taking states
  const [attemptId, setAttemptId] = useState('');
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [activeQIdx, setActiveQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({}); // { questionId: "A" }
  const [timeLeft, setTimeLeft] = useState(0); // in seconds
  const [initialTime, setInitialTime] = useState(0);
  
  // Results states
  const [score, setScore] = useState(0);

  useEffect(() => {
    if (examId) {
      getById('/exams', examId)
        .then((res) => {
          setExam(res.data.data);
          // 2 minutes per question default timer
          const duration = res.data.data.totalQuestions * 120;
          setTimeLeft(duration);
          setInitialTime(duration);
        })
        .catch((err) => console.error(err))
        .finally(() => setLoading(false));
    }
  }, [examId]);

  // Timer Countdown loop
  useEffect(() => {
    if (step !== 'taking' || timeLeft <= 0) {
      if (timeLeft === 0 && step === 'taking') {
        handleSubmitExam();
      }
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft, step]);

  const handleStartExam = async () => {
    if (!exam) return;
    setLoading(true);
    try {
      // 1. Start attempt on backend
      const startRes = await create('/attempts/start', { examId: exam.id });
      const attId = startRes.data.data.attemptId;
      setAttemptId(attId);

      // 2. Fetch randomized sanitized questions
      const qRes = await getList(`/attempts/questions/${attId}`);
      setQuestions(qRes.data.data);
      
      // Reset answers map
      setAnswers({});
      setActiveQIdx(0);
      setStep('taking');
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Failed to start exam. Check payment status.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = (qId: string, optKey: string) => {
    setAnswers(prev => ({
      ...prev,
      [qId]: optKey
    }));
  };

  const handleSubmitExam = async () => {
    if (!attemptId) return;
    setLoading(true);

    const formattedAnswers = Object.entries(answers).map(([qId, opt]) => ({
      questionId: qId,
      selectedOption: opt
    }));

    const timeTaken = initialTime - timeLeft;

    try {
      const res = await create(`/attempts/${attemptId}/submit`, {
        answers: formattedAnswers,
        timeTaken
      });
      setScore(res.data.data.score);
      setStep('submitted');
    } catch (e: any) {
      toast.error('Failed to submit exam. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (loading) return <Loader />;
  if (!exam) return <div>Exam not found.</div>;

  return (
    <div className="space-y-6 text-left">
      <Toaster position="top-right" richColors />

      {/* STEP 1: PRE-EXAM INSTRUCTIONS */}
      {step === 'instructions' && (
        <div className="max-w-2xl mx-auto bg-white rounded-2xl p-8 border border-slate-100 shadow-xs">
          <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 mb-6">
            <Link to="/student/home" className="hover:text-primary transition flex items-center">
              <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Back to Dashboard
            </Link>
          </div>

          <h1 className="text-2xl font-extrabold text-slate-900 mb-2">{exam.title}</h1>
          <p className="text-xs text-slate-400 font-semibold mb-6 uppercase tracking-wider">{exam.type} ASSESSMENT</p>

          <div className="bg-slate-50 p-6 rounded-xl border border-slate-100 mb-6 space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">Exam Rules & Guidelines:</h3>
            <ul className="text-xs text-slate-600 space-y-2 list-disc list-inside">
              <li>Positive Marks per Correct Answer: <span className="font-bold text-slate-900">+{exam.positiveMark}</span></li>
              <li>Negative Marks per Incorrect Answer: <span className="font-bold text-slate-900">-{exam.negativeMark}</span></li>
              <li>Total Questions: <span className="font-bold text-slate-900">{exam.totalQuestions}</span></li>
              <li>Duration: <span className="font-bold text-slate-900">{exam.totalQuestions * 2} minutes</span></li>
              <li>Do not refresh the page or exit the browser tab. Doing so will submit the exam automatically.</li>
            </ul>
          </div>

          <button
            onClick={handleStartExam}
            className="w-full inline-flex items-center justify-center rounded-lg bg-primary py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-primary-mid transition"
          >
            I Agree, Start Exam <ChevronRight className="h-4 w-4 ml-1" />
          </button>
        </div>
      )}

      {/* STEP 2: ACTIVE EXAM SIMULATOR */}
      {step === 'taking' && questions.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Main Question view */}
          <div className="lg:col-span-3 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <span className="text-sm font-bold text-slate-400">
                Question {activeQIdx + 1} of {questions.length}
              </span>
              <div className="flex items-center text-sm font-bold text-danger bg-danger-bg px-3 py-1 rounded-full border border-danger/10">
                <Clock className="h-4 w-4 mr-1.5 animate-pulse" /> {formatTime(timeLeft)}
              </div>
            </div>

            {/* Question Text */}
            <div className="space-y-4">
              <div className="text-sm font-semibold text-slate-700 bg-slate-50 px-3 py-1.5 rounded-lg border w-fit">
                Subject: {questions[activeQIdx].subject}
              </div>
              
              <div className="space-y-2">
                <p className="text-base font-bold text-slate-900 leading-relaxed">
                  {questions[activeQIdx].questionText_en}
                </p>
                {questions[activeQIdx].questionText_gu && (
                  <p className="text-base font-bold text-primary leading-relaxed border-t border-slate-50 pt-2">
                    {questions[activeQIdx].questionText_gu}
                  </p>
                )}
              </div>
            </div>

            {/* MCQ Options */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
              {questions[activeQIdx].options.map((opt) => {
                const isSelected = answers[questions[activeQIdx].id] === opt.key;
                return (
                  <button
                    key={opt.key}
                    onClick={() => handleSelectOption(questions[activeQIdx].id, opt.key)}
                    className={`p-4 rounded-xl border text-left font-semibold text-sm transition-all flex items-center space-x-3 ${
                      isSelected
                        ? 'border-primary bg-primary-light text-primary shadow-xs'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center border font-bold text-xs ${
                      isSelected ? 'bg-primary border-primary text-white' : 'border-slate-300 text-slate-500'
                    }`}>
                      {opt.key}
                    </span>
                    <div className="flex flex-col">
                      <span>{opt.text_en}</span>
                      {opt.text_gu && <span className="text-xs text-primary/80 mt-0.5">{opt.text_gu}</span>}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Footer buttons */}
            <div className="flex justify-between border-t border-slate-100 pt-6 mt-8">
              <button
                disabled={activeQIdx === 0}
                onClick={() => setActiveQIdx(prev => prev - 1)}
                className="inline-flex items-center rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4 mr-1" /> Previous
              </button>
              
              {activeQIdx < questions.length - 1 ? (
                <button
                  onClick={() => setActiveQIdx(prev => prev + 1)}
                  className="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-mid transition"
                >
                  Next <ChevronRight className="h-4 w-4 ml-1" />
                </button>
              ) : (
                <button
                  onClick={handleSubmitExam}
                  className="inline-flex items-center rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition"
                >
                  Submit Exam
                </button>
              )}
            </div>
          </div>

          {/* Sidebar Question Nav Grid */}
          <div className="lg:col-span-1 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs h-fit space-y-6">
            <h3 className="font-bold text-slate-900 text-base">Questions Status</h3>
            <div className="grid grid-cols-5 gap-2.5">
              {questions.map((q, idx) => {
                const isCurrent = idx === activeQIdx;
                const isAnswered = answers[q.id] !== undefined;

                return (
                  <button
                    key={q.id}
                    onClick={() => setActiveQIdx(idx)}
                    className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-xs border transition ${
                      isCurrent
                        ? 'border-primary ring-2 ring-primary-light bg-primary-light text-primary'
                        : isAnswered
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                        : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <div className="border-t border-slate-100 pt-4 text-xs font-semibold text-slate-400 space-y-2">
              <div className="flex items-center"><span className="w-3.5 h-3.5 bg-emerald-50 border border-emerald-500 rounded mr-2" /> Answered</div>
              <div className="flex items-center"><span className="w-3.5 h-3.5 bg-slate-50 border border-slate-200 rounded mr-2" /> Unanswered</div>
              <div className="flex items-center"><span className="w-3.5 h-3.5 border-primary border-2 rounded mr-2" /> Current Question</div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: SUBMITTED SUCCESS PAGE */}
      {step === 'submitted' && (
        <div className="max-w-md mx-auto bg-white rounded-2xl p-8 border border-slate-100 shadow-xs text-center space-y-6">
          <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto border border-emerald-100">
            <CheckCircle className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 mb-1.5">Exam Submitted Successfully!</h1>
            <p className="text-sm text-slate-500">Your answers have been saved and evaluated.</p>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 max-w-xs mx-auto">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Score Obtained</p>
            <p className="text-3xl font-extrabold text-primary mt-1">{score} Marks</p>
          </div>

          <button
            onClick={() => navigate('/student/home')}
            className="w-full inline-flex items-center justify-center rounded-lg bg-primary py-2 text-sm font-semibold text-white shadow-xs hover:bg-primary-mid transition"
          >
            Return to Dashboard
          </button>
        </div>
      )}
    </div>
  );
}
