import React, { useState, useEffect } from 'react';
import { getList } from '@/api/common';
import { useAuthStore } from '@/store/auth';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, Column } from '@/components/common/DataTable';
import { Loader } from '@/components/common/Loader';
import { Trophy } from 'lucide-react';
import { toast, Toaster } from 'sonner';

interface ExamOption {
  id: string;
  title: string;
}

interface RankingItem {
  rank: number;
  studentName: string;
  rollNo: string;
  standard: string;
  division: string;
  score: number;
  timeTaken: number;
}

export function SchoolResults() {
  const { user } = useAuthStore();
  const [exams, setExams] = useState<ExamOption[]>([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [rankings, setRankings] = useState<RankingItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getList('/exams', { all: true })
      .then(res => {
        setExams(res.data.data);
        if (res.data.data.length > 0) {
          setSelectedExamId(res.data.data[0].id);
        }
      })
      .catch(err => console.error(err));
  }, []);

  useEffect(() => {
    if (!selectedExamId || !user?.schoolId) return;

    setLoading(true);
    getList(`/results/exam/${selectedExamId}/school/${user.schoolId}`)
      .then(res => setRankings(res.data.data))
      .catch(err => toast.error('Failed to load school rankings'))
      .finally(() => setLoading(false));
  }, [selectedExamId, user]);

  const columns: Column<RankingItem>[] = [
    {
      key: 'rank',
      header: 'School Rank',
      render: (row) => (
        <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full font-bold text-xs ${
          row.rank === 1 ? 'bg-amber-100 text-amber-800' :
          row.rank === 2 ? 'bg-slate-100 text-slate-800' :
          row.rank === 3 ? 'bg-orange-100 text-orange-850' : 'bg-slate-50 text-slate-600'
        }`}>
          {row.rank}
        </span>
      )
    },
    { key: 'studentName', header: 'Student Name' },
    { key: 'standard', header: 'Std' },
    { key: 'division', header: 'Div' },
    { key: 'rollNo', header: 'Roll No' },
    {
      key: 'score',
      header: 'Score Obtained',
      render: (row) => <span className="font-bold text-primary">{row.score} Marks</span>
    },
    {
      key: 'timeTaken',
      header: 'Time Taken',
      render: (row) => `${Math.floor(row.timeTaken / 60)}m ${row.timeTaken % 60}s`
    }
  ];

  return (
    <div className="space-y-6 text-left">
      <Toaster position="top-right" richColors />
      <PageHeader
        title="Results & School Rankings"
        subtitle="Select an exam paper below to review student marks and local school leaderboard standings"
      />

      <div className="max-w-xs mb-4">
        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Select Exam Paper</label>
        <select
          value={selectedExamId}
          onChange={(e) => setSelectedExamId(e.target.value)}
          className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-hidden focus:border-primary focus:ring-1 focus:ring-primary"
        >
          {exams.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}
        </select>
      </div>

      {loading ? (
        <Loader />
      ) : rankings.length > 0 ? (
        <DataTable columns={columns} data={rankings} loading={false} />
      ) : (
        <div className="text-center py-12 bg-white rounded-2xl border border-slate-100 shadow-xs">
          <Trophy className="mx-auto h-12 w-12 text-slate-300 mb-3" />
          <p className="text-sm font-semibold text-slate-500">No exam attempts submitted yet for this exam.</p>
        </div>
      )}
    </div>
  );
}
