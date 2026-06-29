import React, { useEffect, useState } from 'react';
import { getList } from '@/api/common';
import { PageHeader } from '@/components/common/PageHeader';
import { Loader } from '@/components/common/Loader';
import { DollarSign, School, Users, FileText, CheckCircle2, AlertCircle, XCircle } from 'lucide-react';

interface DashboardData {
  totalRevenue: number;
  totalSchools: number;
  totalStudents: number;
  totalExams: number;
  paymentsBreakdown: {
    pending: number;
    approved: number;
    rejected: number;
  };
  schools: {
    schoolId: string;
    name: string;
    studentsCount: number;
  }[];
}

export function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getList('/dashboard/super-admin')
      .then((res) => setData(res.data.data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader />;
  if (!data) return <div>Failed to load dashboard data.</div>;

  return (
    <div className="space-y-6">
      <PageHeader title="Super Admin Dashboard" subtitle="Overview of platform performance, registration counts, and financial breakdown" />
      
      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Revenue</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">₹{data.totalRevenue.toLocaleString()}</p>
          </div>
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
            <DollarSign className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Registered Schools</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{data.totalSchools}</p>
          </div>
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
            <School className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Students</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{data.totalStudents}</p>
          </div>
          <div className="w-12 h-12 bg-violet-50 text-violet-600 rounded-xl flex items-center justify-center">
            <Users className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Created Exams</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{data.totalExams}</p>
          </div>
          <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center">
            <FileText className="h-6 w-6" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Payment Breakdown Chart/Representation */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs lg:col-span-1 text-left">
          <h3 className="font-bold text-slate-900 text-base mb-5">Payment Verification Breakdown</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3.5 bg-emerald-50/50 rounded-xl border border-emerald-100/50">
              <div className="flex items-center space-x-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                <span className="text-sm font-semibold text-slate-700">Approved</span>
              </div>
              <span className="text-base font-bold text-emerald-700">{data.paymentsBreakdown.approved}</span>
            </div>

            <div className="flex items-center justify-between p-3.5 bg-amber-50/50 rounded-xl border border-amber-100/50">
              <div className="flex items-center space-x-3">
                <AlertCircle className="h-5 w-5 text-amber-600" />
                <span className="text-sm font-semibold text-slate-700">Pending Verification</span>
              </div>
              <span className="text-base font-bold text-amber-700">{data.paymentsBreakdown.pending}</span>
            </div>

            <div className="flex items-center justify-between p-3.5 bg-red-50/50 rounded-xl border border-red-100/50">
              <div className="flex items-center space-x-3">
                <XCircle className="h-5 w-5 text-red-600" />
                <span className="text-sm font-semibold text-slate-700">Rejected</span>
              </div>
              <span className="text-base font-bold text-red-700">{data.paymentsBreakdown.rejected}</span>
            </div>
          </div>
        </div>

        {/* School-wise Student Counts */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs lg:col-span-2 text-left">
          <h3 className="font-bold text-slate-900 text-base mb-5">School Wise Registrations</h3>
          <div className="overflow-y-auto max-h-[220px] divide-y divide-slate-100 pr-1">
            {data.schools.length > 0 ? (
              data.schools.map((sch) => (
                <div key={sch.schoolId} className="flex items-center justify-between py-3">
                  <span className="text-sm font-semibold text-slate-700">{sch.name}</span>
                  <span className="text-sm font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                    {sch.studentsCount} Students
                  </span>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400 py-4 text-center">No schools registered yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
