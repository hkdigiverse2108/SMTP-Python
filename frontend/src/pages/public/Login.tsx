import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '@/store/auth';
import { create } from '@/api/common';
import { FormField } from '@/components/common/FormField';
import { GraduationCap, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { toast, Toaster } from 'sonner';

const schema = z.object({
  mobile: z.string().min(10, { message: 'Mobile must be at least 10 digits' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters' }),
});

type FormData = z.infer<typeof schema>;

export function Login() {
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const { login: setAuth } = useAuthStore();
  
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const res = await create('/auth/login', data);
      const { access_token, user } = res.data;
      
      setAuth(user, access_token);
      toast.success('Logged in successfully!');
      
      if (user.role === 'super_admin') {
        navigate('/admin/dashboard');
      } else if (user.role === 'school_admin') {
        navigate('/school/dashboard');
      } else {
        navigate('/student/home');
      }
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Invalid mobile or password');
    } finally {
      setLoading(false);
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
          <h2 className="text-2xl font-extrabold text-slate-900">Admin Login Portal</h2>
          <p className="mt-1.5 text-xs text-slate-500">For Super Admins & School Administrators</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormField label="Mobile Number" error={errors.mobile?.message} required>
            <input
              type="text"
              {...register('mobile')}
              placeholder="e.g. 9999999999"
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
            />
          </FormField>

          <FormField label="Password" error={errors.password?.message} required>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                {...register('password')}
                placeholder="••••••••"
                className="block w-full pl-3 pr-10 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </FormField>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center rounded-lg bg-primary py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-primary-mid transition disabled:opacity-40"
          >
            {loading ? 'Logging in...' : 'Login to Dashboard'}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-slate-100 text-center">
          <Link
            to="/student-login"
            className="inline-flex items-center text-sm font-semibold text-primary hover:text-primary-mid transition"
          >
            Are you a Student? Log in here <ArrowRight className="h-4 w-4 ml-1.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
