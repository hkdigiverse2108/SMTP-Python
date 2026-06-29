import React, { useEffect, useState } from 'react';
import { getList } from '@/api/common';
import { PageHeader } from '@/components/common/PageHeader';
import { Loader } from '@/components/common/Loader';
import { Users, DollarSign, Award, GraduationCap } from 'lucide-react';

interface SchoolDashboardData {
  schoolId: string;
  schoolName: string;
  totalStudents: number;
  totalRevenue: number;
  paidStudents: number;
  unpaidStudents: number;
  totalAttempts: number;
}

export function SchoolDashboard() {
  const [data, setData] = useState<SchoolDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getList('/dashboard/school-admin')
      .then(res => setData(res.data.data))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader />;
  if (!data) return <div>Failed to load dashboard metrics.</div>;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${data.schoolName} Dashboard`}
        subtitle="Manage registrations, track fee payment statuses, and review student attempt diagnostics"
      />

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Students</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{data.totalStudents}</p>
          </div>
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
            <Users className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Payments Approved</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{data.paidStudents} Students</p>
          </div>
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
            <DollarSign className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Pending Payments</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{data.unpaidStudents} Students</p>
          </div>
          <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center">
            <DollarSign className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Attempts</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{data.totalAttempts}</p>
          </div>
          <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center">
            <Award className="h-6 w-6" />
          </div>
        </div>
      </div>
    </div>
  );
}
