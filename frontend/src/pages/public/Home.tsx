import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getList } from '@/api/common';
import { GraduationCap, Award, BookOpen, Clock, ShieldCheck, ChevronRight } from 'lucide-react';
import { Loader } from '@/components/common/Loader';

interface Banner {
  id: string;
  imageUrl: string;
  title?: string;
}

export function Home() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    getList('/content/banners')
      .then((res) => {
        setBanners(res.data.data);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (banners.length === 0) return;
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [banners]);

  return (
    <div className="bg-slate-50 min-h-screen">
      {/* Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <GraduationCap className="h-8 w-8 text-primary" />
            <span className="font-bold text-xl text-primary tracking-tight">Competitive Exam Platform</span>
          </div>
          <div className="flex items-center space-x-4">
            <Link to="/about" className="text-sm font-semibold text-slate-600 hover:text-slate-900">About</Link>
            <Link to="/faq" className="text-sm font-semibold text-slate-600 hover:text-slate-900">FAQ</Link>
            <Link to="/contact" className="text-sm font-semibold text-slate-600 hover:text-slate-900">Contact</Link>
            <Link
              to="/student-login"
              className="inline-flex items-center justify-center rounded-lg bg-primary-light px-4 py-2 text-sm font-semibold text-primary hover:bg-primary-light/80 transition"
            >
              Student Login
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-mid transition shadow-sm"
            >
              Admin Login
            </Link>
          </div>
        </div>
      </header>

      {/* Hero / Banners Section */}
      <section className="relative w-full h-[400px] overflow-hidden bg-slate-900">
        {loading ? (
          <Loader />
        ) : banners.length > 0 ? (
          <div className="w-full h-full relative">
            {banners.map((slide, index) => (
              <div
                key={slide.id}
                className={`absolute inset-0 transition-opacity duration-1000 ${
                  index === currentSlide ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
              >
                <img src={slide.imageUrl} alt={slide.title || 'Banner'} className="w-full h-full object-cover opacity-60" />
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-t from-slate-950/80 to-transparent">
                  <div className="text-center px-4 max-w-2xl">
                    <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight mb-4 drop-shadow-md">
                      {slide.title || 'Prepare For Your Future Success'}
                    </h1>
                    <p className="text-slate-200 text-lg mb-8 drop-shadow-sm">
                      Master competitive exams with structured test series, online assessments, and high-quality video tutorials.
                    </p>
                    <div className="flex justify-center space-x-4">
                      <Link
                        to="/student-login"
                        className="bg-primary hover:bg-primary-mid text-white px-6 py-3 rounded-lg font-semibold text-base transition shadow-md flex items-center"
                      >
                        Get Started <ChevronRight className="h-5 w-5 ml-1" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-r from-primary to-primary-mid text-white">
            <div className="text-center px-4 max-w-2xl">
              <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-4 text-white">
                Empowering School Students for Competitive Exams
              </h1>
              <p className="text-slate-100 text-lg mb-8">
                Structured assessments, randomized mock tests, and real-time rankings to elevate your learning.
              </p>
              <div className="flex justify-center space-x-4">
                <Link
                  to="/student-login"
                  className="bg-white text-primary hover:bg-slate-50 px-6 py-3 rounded-lg font-bold text-base transition shadow-md flex items-center"
                >
                  Start Testing Now <ChevronRight className="h-5 w-5 ml-1" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Features Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Why Choose Our Exam Platform?</h2>
          <p className="mt-4 text-lg text-slate-500 max-w-2xl mx-auto">
            Everything you need to excel in school competitive entrance exams, structured by experts.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-xs hover:shadow-md transition">
            <div className="w-12 h-12 bg-primary-light text-primary rounded-xl flex items-center justify-center mb-6">
              <Award className="h-6 w-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-3">Live Rankings</h3>
            <p className="text-slate-500 text-sm leading-relaxed">
              Instantly view school-wise and overall state-level rank tables upon result release to know where you stand.
            </p>
          </div>

          <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-xs hover:shadow-md transition">
            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center mb-6">
              <BookOpen className="h-6 w-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-3">Rich Video Tutorials</h3>
            <p className="text-slate-500 text-sm leading-relaxed">
              Watch curated learning content with interactive checkpoint quizzes that lock/unlock at specific timestamps.
            </p>
          </div>

          <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-xs hover:shadow-md transition">
            <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center mb-6">
              <Clock className="h-6 w-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-3">Real Exam Simulator</h3>
            <p className="text-slate-500 text-sm leading-relaxed">
              Experience the actual exam interface with active timers, negative marking, and automated instant scoring.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-8 text-center text-slate-500 text-sm">
        <p>© 2026 Competitive Exam Platform. All rights reserved.</p>
      </footer>
    </div>
  );
}
