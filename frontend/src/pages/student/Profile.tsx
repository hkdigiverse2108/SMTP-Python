import React, { useEffect, useState } from 'react';
import { getList } from '@/api/common';
import { useAuthStore } from '@/store/auth';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, Column } from '@/components/common/DataTable';
import { Loader } from '@/components/common/Loader';
import { User, Award, School, Mail, Phone, Calendar, Edit2 } from 'lucide-react';
import dayjs from 'dayjs';
import { Modal } from '@/components/common/Modal';
import { FormField } from '@/components/common/FormField';
import { toast, Toaster } from 'sonner';
import api from '@/api/client';

interface AttemptItem {
  id: string;
  examId: string;
  score: number;
  timeTaken: number;
  submittedAt: string;
  exam: {
    title: string;
    type: string;
  };
}

export function StudentProfile() {
  const { user, login } = useAuthStore();
  const [attempts, setAttempts] = useState<AttemptItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Edit Profile States
  const [editOpen, setEditOpen] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profileMobile, setProfileMobile] = useState('');
  const [editLoading, setEditLoading] = useState(false);

  const openEditModal = () => {
    if (user) {
      setProfileName(user.name);
      setProfileEmail(user.email || '');
      setProfileMobile(user.mobile);
    }
    setEditOpen(true);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditLoading(true);
    try {
      const res = await api.put('/auth/profile', {
        name: profileName,
        email: profileEmail || null,
        mobile: profileMobile,
      });
      const token = localStorage.getItem('token') || '';
      login(res.data, token);
      toast.success('Profile updated successfully!');
      setEditOpen(false);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to update profile');
    } finally {
      setEditLoading(false);
    }
  };

  useEffect(() => {
    getList('/attempts/my')
      .then(res => setAttempts(res.data.data))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const columns: Column<AttemptItem>[] = [
    {
      key: 'examTitle',
      header: 'Exam Paper',
      render: (row) => row.exam?.title || 'Unknown Exam'
    },
    {
      key: 'examType',
      header: 'Type',
      render: (row) => row.exam?.type.toUpperCase() || 'MOCK'
    },
    {
      key: 'score',
      header: 'Marks Scored',
      render: (row) => <span className="font-bold text-primary">{row.score} Marks</span>
    },
    {
      key: 'timeTaken',
      header: 'Time Taken',
      render: (row) => `${Math.floor(row.timeTaken / 60)}m ${row.timeTaken % 60}s`
    },
    {
      key: 'submittedAt',
      header: 'Attempted On',
      render: (row) => dayjs(row.submittedAt).format('DD MMM YYYY, hh:mm A')
    }
  ];

  return (
    <div className="space-y-8 text-left">
      <Toaster position="top-right" richColors />
      <PageHeader title="My Profile" subtitle="Manage your student profile card, registration credentials, and review assessment analytics" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="lg:col-span-1 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs h-fit space-y-6">
          <div className="flex flex-col items-center border-b border-slate-100 pb-6">
            <div className="w-20 h-20 bg-primary-light text-primary font-bold rounded-full flex items-center justify-center text-3xl shadow-sm mb-4">
              {user?.name?.[0]?.toUpperCase() || 'S'}
            </div>
            <h3 className="text-lg font-bold text-slate-900">{user?.name}</h3>
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100 mt-2">
              OTR: {user?.otr}
            </span>
          </div>

          <div className="space-y-4">
            <div className="flex items-center space-x-3 text-sm text-slate-600">
              <Phone className="h-4.5 w-4.5 text-slate-400" />
              <span>{user?.mobile}</span>
            </div>

            {user?.email && (
              <div className="flex items-center space-x-3 text-sm text-slate-600">
                <Mail className="h-4.5 w-4.5 text-slate-400" />
                <span className="truncate">{user.email}</span>
              </div>
            )}

            <div className="flex items-center space-x-3 text-sm text-slate-600">
              <Calendar className="h-4.5 w-4.5 text-slate-400" />
              <span>DOB: {user?.dob}</span>
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-2">
              <div className="flex justify-between text-xs font-semibold text-slate-500">
                <span>Standard</span>
                <span className="text-slate-900 font-bold">{user?.standard}</span>
              </div>
              <div className="flex justify-between text-xs font-semibold text-slate-500">
                <span>Division</span>
                <span className="text-slate-900 font-bold">{user?.division}</span>
              </div>
              <div className="flex justify-between text-xs font-semibold text-slate-500">
                <span>Roll Number</span>
                <span className="text-slate-900 font-bold">{user?.rollNo}</span>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <button
                onClick={openEditModal}
                className="w-full inline-flex items-center justify-center space-x-2 px-4 py-2 border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 transition cursor-pointer"
              >
                <Edit2 className="h-4 w-4 text-slate-500" />
                <span>Edit Profile</span>
              </button>
            </div>
          </div>
        </div>

        {/* Attempts History */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs h-fit">
          <h3 className="font-bold text-slate-900 text-base mb-5 flex items-center">
            <Award className="h-5 w-5 mr-2 text-primary" /> Past Attempted Assessments
          </h3>

          {loading ? (
            <Loader />
          ) : attempts.length > 0 ? (
            <DataTable columns={columns} data={attempts} loading={false} />
          ) : (
            <div className="text-center py-12">
              <p className="text-slate-400 text-sm">No competitive exams attempted yet.</p>
            </div>
          )}
        </div>
      </div>

      {/* Edit Profile Modal */}
      <Modal isOpen={editOpen} onClose={() => setEditOpen(false)} title="Edit Profile">
        <form onSubmit={handleUpdateProfile} className="space-y-4 text-left">
          <FormField label="Full Name" required>
            <input
              type="text"
              required
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </FormField>
          <FormField label="Mobile Number" required>
            <input
              type="text"
              required
              value={profileMobile}
              onChange={(e) => setProfileMobile(e.target.value)}
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </FormField>
          <FormField label="Email Address">
            <input
              type="email"
              value={profileEmail}
              onChange={(e) => setProfileEmail(e.target.value)}
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </FormField>
          <div className="flex justify-end space-x-2 border-t border-slate-100 pt-4 mt-6">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={editLoading}
              className="px-4 py-2 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-primary-mid transition disabled:opacity-40"
            >
              {editLoading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
