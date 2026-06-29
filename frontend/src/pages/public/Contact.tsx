import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { create } from '@/api/common';
import { FormField } from '@/components/common/FormField';
import { GraduationCap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast, Toaster } from 'sonner';

const schema = z.object({
  name: z.string().min(2, { message: 'Name is required' }),
  email: z.string().email({ message: 'Invalid email address' }),
  phone: z.string().min(10, { message: 'Phone number must be at least 10 digits' }),
  message: z.string().min(10, { message: 'Message must be at least 10 characters' }),
});

type FormData = z.infer<typeof schema>;

export function Contact() {
  const [submitting, setSubmitting] = useState(false);
  const { register, handleSubmit, formState: { errors }, reset } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setSubmitting(true);
    try {
      await create('/content/contact', data);
      toast.success('Your message has been submitted successfully!');
      reset();
    } catch (e) {
      toast.error('Failed to submit inquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-50 min-h-screen">
      <Toaster position="top-right" richColors />
      {/* Navbar */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-2">
            <GraduationCap className="h-8 w-8 text-primary" />
            <span className="font-bold text-xl text-primary tracking-tight">Competitive Exam Platform</span>
          </Link>
          <div className="flex items-center space-x-4">
            <Link to="/" className="text-sm font-semibold text-slate-600 hover:text-slate-900">Home</Link>
            <Link to="/about" className="text-sm font-semibold text-slate-600 hover:text-slate-900">About</Link>
            <Link to="/faq" className="text-sm font-semibold text-slate-600 hover:text-slate-900">FAQ</Link>
          </div>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl p-8 border border-slate-100 shadow-xs">
          <h1 className="text-2xl font-bold text-slate-900 text-left mb-2">Contact Us</h1>
          <p className="text-slate-500 text-sm text-left mb-6">Have questions? Fill out the form below and we will get back to you shortly.</p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <FormField label="Full Name" error={errors.name?.message} required>
              <input
                type="text"
                {...register('name')}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
              />
            </FormField>

            <FormField label="Email Address" error={errors.email?.message} required>
              <input
                type="email"
                {...register('email')}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
              />
            </FormField>

            <FormField label="Phone Number" error={errors.phone?.message} required>
              <input
                type="text"
                {...register('phone')}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
              />
            </FormField>

            <FormField label="Message" error={errors.message?.message} required>
              <textarea
                rows={4}
                {...register('message')}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
              />
            </FormField>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center rounded-lg bg-primary py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-primary-mid transition disabled:opacity-40"
            >
              {submitting ? 'Submitting...' : 'Send Message'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
