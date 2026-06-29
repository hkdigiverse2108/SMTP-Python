import React, { useEffect, useState } from 'react';
import { getList } from '@/api/common';
import { Loader } from '@/components/common/Loader';
import { GraduationCap } from 'lucide-react';
import { Link } from 'react-router-dom';

export function About() {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getList('/content/about')
      .then((res) => {
        setContent(res.data.data.content);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-slate-50 min-h-screen">
      {/* Navbar */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-2">
            <GraduationCap className="h-8 w-8 text-primary" />
            <span className="font-bold text-xl text-primary tracking-tight">Competitive Exam Platform</span>
          </Link>
          <div className="flex items-center space-x-4">
            <Link to="/" className="text-sm font-semibold text-slate-600 hover:text-slate-900">Home</Link>
            <Link to="/faq" className="text-sm font-semibold text-slate-600 hover:text-slate-900">FAQ</Link>
            <Link to="/contact" className="text-sm font-semibold text-slate-600 hover:text-slate-900">Contact</Link>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl p-8 border border-slate-100 shadow-xs text-left">
          <h1 className="text-3xl font-extrabold text-slate-900 mb-6">About Us</h1>
          
          {loading ? (
            <Loader />
          ) : (
            <div 
              className="prose prose-slate max-w-none text-slate-600 leading-relaxed space-y-4"
              dangerouslySetInnerHTML={{ __html: content || 'Welcome to our Competitive Exam Platform.' }}
            />
          )}
        </div>
      </main>
    </div>
  );
}
