import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '@/store/auth';
import { create } from '@/api/common';
import { FormField } from '@/components/common/FormField';
import { Modal } from '@/components/common/Modal';
import { GraduationCap, ArrowRight, HelpCircle } from 'lucide-react';
import { toast, Toaster } from 'sonner';

const schema = z.object({
  otr: z.string().length(8, { message: 'OTR must be exactly 8 digits' }),
  dob: z.string().min(10, { message: 'DOB must be in DD/MM/YYYY format' }),
});

const forgotSchema = z.object({
  email: z.string().email({ message: 'Invalid email address' }),
});

type FormData = z.infer<typeof schema>;
type ForgotData = z.infer<typeof forgotSchema>;

export function StudentLogin() {
  const [loading, setLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const navigate = useNavigate();
  const { login: setAuth } = useAuthStore();
  
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const { register: registerForgot, handleSubmit: handleForgotSubmit, formState: { errors: forgotErrors } } = useForm<ForgotData>({
    resolver: zodResolver(forgotSchema),
  });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const res = await create('/auth/student-login', data);
      const { access_token, user } = res.data;
      
      setAuth(user, access_token);
      toast.success('Student logged in successfully!');
      navigate('/student/home');
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Invalid OTR or Date of Birth');
    } finally {
      setLoading(false);
    }
  };

  const onForgotSubmit = async (data: ForgotData) => {
    setForgotLoading(true);
    try {
      const res = await create('/auth/forgot-otr', data);
      toast.success(res.data.message || 'OTR sent successfully!');
      setForgotOpen(false);
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Failed to send OTR. Check your email address.');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8">
      <Toaster position="top-right" richColors />
      <div className="max-w-md w-full bg-white rounded-2xl p-8 border border-slate-100 shadow-xs">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 bg-primary-light text-primary rounded-xl flex items-center justify-center mb-3">
            <GraduationCap className="h-6 w-6" />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900">Student Exam Portal</h2>
          <p className="mt-1.5 text-xs text-slate-500">Sign in to attempt exams and watch videos</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormField label="One-Time Registration (OTR)" error={errors.otr?.message} required>
            <input
              type="text"
              {...register('otr')}
              placeholder="8-digit number"
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
            />
          </FormField>

          <FormField label="Date of Birth" error={errors.dob?.message} required>
            <input
              type="text"
              {...register('dob')}
              placeholder="DD/MM/YYYY"
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
            />
          </FormField>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setForgotOpen(true)}
              className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-primary transition"
            >
              <HelpCircle className="h-3.5 w-3.5 mr-1" /> Forgot OTR?
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center rounded-lg bg-primary py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-primary-mid transition disabled:opacity-40"
          >
            {loading ? 'Logging in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-slate-100 text-center">
          <Link
            to="/adminlogin"
            className="inline-flex items-center text-sm font-semibold text-slate-600 hover:text-slate-900 transition"
          >
            Are you an Administrator? Log in here <ArrowRight className="h-4 w-4 ml-1.5" />
          </Link>
        </div>
      </div>

      {/* Forgot OTR Modal */}
      <Modal isOpen={forgotOpen} onClose={() => setForgotOpen(false)} title="Recover OTR">
        <form onSubmit={handleForgotSubmit(onForgotSubmit)} className="space-y-4">
          <p className="text-sm text-slate-500">Enter your registered email address below, and we will send you your OTR number.</p>
          <FormField label="Email Address" error={forgotErrors.email?.message} required>
            <input
              type="email"
              {...registerForgot('email')}
              placeholder="student@example.com"
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
            />
          </FormField>
          <div className="flex justify-end space-x-2 border-t border-slate-100 pt-4 mt-6">
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={forgotLoading}
              className="px-4 py-2 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-primary-mid transition disabled:opacity-40"
            >
              {forgotLoading ? 'Sending...' : 'Send OTR'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
