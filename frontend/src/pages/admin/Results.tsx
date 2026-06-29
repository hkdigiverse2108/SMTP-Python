import React, { useState, useEffect } from 'react';
import { getList } from '@/api/common';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, Column } from '@/components/common/DataTable';
import { Loader } from '@/components/common/Loader';
import { Trophy } from 'lucide-react';
import { toast, Toaster } from 'sonner';

interface ExamOption {
  id: string;
  title: string;
}

interface SchoolOption {
  id: string;
  name: string;
}

interface RankingItem {
  rank: number;
  studentName: string;
  rollNo: string;
  standard: string;
  division: string;
  schoolName: string;
  score: number;
  timeTaken: number;
}

export function Results() {
  const [exams, setExams] = useState<ExamOption[]>([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  
  const [schools, setSchools] = useState<SchoolOption[]>([]);
  const [selectedSchoolId, setSelectedSchoolId] = useState('all');
  
  const [rankings, setRankings] = useState<RankingItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Fetch Exams
    getList('/exams', { all: true })
      .then(res => {
        setExams(res.data.data);
        if (res.data.data.length > 0) {
          setSelectedExamId(res.data.data[0].id);
        }
      })
      .catch(err => console.error(err));

    // Fetch Schools
    getList('/schools', { all: true })
      .then(res => setSchools(res.data.data))
      .catch(err => console.error(err));
  }, []);

  useEffect(() => {
    if (!selectedExamId) return;

    setLoading(true);
    const url = selectedSchoolId === 'all'
      ? `/results/exam/${selectedExamId}/overall`
      : `/results/exam/${selectedExamId}/school/${selectedSchoolId}`;

    getList(url)
      .then(res => setRankings(res.data.data))
      .catch(err => toast.error('Failed to load rankings'))
      .finally(() => setLoading(false));
  }, [selectedExamId, selectedSchoolId]);

  const columns: Column<RankingItem>[] = [
    {
      key: 'rank',
      header: 'Rank',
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
    { key: 'schoolName', header: 'School Name' },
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
        title="Results & Leaderboard Rankings"
        subtitle="Select exam paper and school to review student marks and analytical performance standings"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-xl mb-4">
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Select Exam Paper</label>
          <select
            value={selectedExamId}
            onChange={(e) => setSelectedExamId(e.target.value)}
            className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-hidden focus:border-primary focus:ring-1 focus:ring-primary"
          >
            {exams.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Select School</label>
          <select
            value={selectedSchoolId}
            onChange={(e) => setSelectedSchoolId(e.target.value)}
            className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-hidden focus:border-primary focus:ring-1 focus:ring-primary"
          >
            <option value="all">All Schools (Overall Rankings)</option>
            {schools.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      </div>

      {loading ? (
        <Loader />
      ) : rankings.length > 0 ? (
        <DataTable columns={columns} data={rankings} loading={false} />
      ) : (
        <div className="text-center py-12 bg-white rounded-2xl border border-slate-100 shadow-xs">
          <Trophy className="mx-auto h-12 w-12 text-slate-300 mb-3" />
          <p className="text-sm font-semibold text-slate-500">No exam attempts submitted yet for this selection.</p>
        </div>
      )}
    </div>
  );
}
