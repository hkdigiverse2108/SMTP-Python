import React, { useEffect, useState } from 'react';
import { getList } from '@/api/common';
import { Loader } from '@/components/common/Loader';
import { GraduationCap, ChevronDown, ChevronUp } from 'lucide-react';
import { Link } from 'react-router-dom';

interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

export function FAQ() {
  const [faqs, setFaqs] = useState<FAQItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  useEffect(() => {
    getList('/content/faqs')
      .then((res) => {
        setFaqs(res.data.data);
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
            <Link to="/about" className="text-sm font-semibold text-slate-600 hover:text-slate-900">About</Link>
            <Link to="/contact" className="text-sm font-semibold text-slate-600 hover:text-slate-900">Contact</Link>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-16">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Frequently Asked Questions</h1>
          <p className="mt-2 text-sm text-slate-500">Quick answers to common questions about exams, payments, and results.</p>
        </div>

        {loading ? (
          <Loader />
        ) : faqs.length > 0 ? (
          <div className="space-y-4">
            {faqs.map((faq, index) => {
              const isOpen = openIndex === index;
              return (
                <div
                  key={faq.id}
                  className="bg-white rounded-xl border border-slate-100 shadow-xs overflow-hidden"
                >
                  <button
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    className="w-full px-6 py-4 flex items-center justify-between text-left font-bold text-slate-900 hover:bg-slate-50/50 transition focus:outline-hidden"
                  >
                    <span>{faq.question}</span>
                    {isOpen ? <ChevronUp className="h-5 w-5 text-slate-400" /> : <ChevronDown className="h-5 w-5 text-slate-400" />}
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 pt-1 border-t border-slate-50 text-slate-600 text-sm leading-relaxed text-left">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12 bg-white rounded-2xl border border-slate-100 shadow-xs">
            <p className="text-slate-500">No FAQs available.</p>
          </div>
        )}
      </main>
    </div>
  );
}
