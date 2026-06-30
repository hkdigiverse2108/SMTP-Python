import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePagination } from '@/hooks/usePagination';
import { remove, getList, create } from '@/api/common';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, Column } from '@/components/common/DataTable';
import { Pagination } from '@/components/common/Pagination';
import { SearchInput } from '@/components/common/SearchInput';
import { Modal } from '@/components/common/Modal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FormField } from '@/components/common/FormField';
import { Plus, Edit2, Trash2, Upload } from 'lucide-react';
import { toast, Toaster } from 'sonner';

interface QuestionItem {
  id: string;
  examId?: string;
  subject: string;
  categoryType: 'easy' | 'medium' | 'hard';
  questionType: 'mcq' | 'statement' | 'pairs';
  questionText_en: string;
  questionText_gu?: string;
  options: { key: string; text_en: string; text_gu?: string }[];
  correctOption: string;
}

export function QuestionsOverview() {
  const navigate = useNavigate();
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [bulkJson, setBulkJson] = useState('');
  
  // Filters
  const [filterSubject, setFilterSubject] = useState('');
  
  // Dropdown lists
  const [masterSubjects, setMasterSubjects] = useState<{ id: string; name: string }[]>([]);

  const { data, page, setPage, setSearch, refetch, isLoading } = 
    usePagination('/questions', 10, {
      subject: filterSubject || undefined
    });

  // Load dropdown options
  useEffect(() => {
    getList('/subjects', { all: true })
      .then(res => setMasterSubjects(res.data.data))
      .catch(err => console.error(err));
  }, []);

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await remove('/questions', deleteId);
      toast.success('Question deleted successfully');
      refetch();
    } catch (e: any) {
      toast.error('Failed to delete question');
    } finally {
      setDeleteId(null);
    }
  };

  const handleBulkUpload = async () => {
    try {
      const parsed = JSON.parse(bulkJson);
      if (!Array.isArray(parsed)) {
        throw new Error('JSON must be an array of questions');
      }
      const formatted = parsed;

      await create('/questions/bulk-upload', formatted);
      toast.success('Bulk questions uploaded successfully!');
      refetch();
      setBulkModalOpen(false);
      setBulkJson('');
    } catch (e: any) {
      toast.error(e.message || 'Invalid JSON format or upload failed');
    }
  };

  const columns: Column<QuestionItem>[] = [
    { key: 'subject', header: 'Subject' },
    {
      key: 'questionType',
      header: 'Type',
      render: (row) => (
        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold ${
          row.questionType === 'statement' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
          row.questionType === 'pairs' ? 'bg-violet-50 text-violet-700 border border-violet-200' :
          'bg-slate-50 text-slate-600 border border-slate-200'
        }`}>
          {row.questionType?.toUpperCase() || 'MCQ'}
        </span>
      )
    },
    { key: 'categoryType', header: 'Difficulty' },
    { key: 'questionText_en', header: 'Question (EN)' },
    { key: 'correctOption', header: 'Ans' },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex space-x-2">
          <button
            onClick={() => navigate(`/admin/questions/${row.id}/edit`)}
            className="p-1 rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition cursor-pointer"
          >
            <Edit2 className="h-4 w-4" />
          </button>
          <button
            onClick={() => setDeleteId(row.id)}
            className="p-1 rounded-md text-danger hover:bg-danger-bg transition cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 text-left">
      <Toaster position="top-right" richColors />
      <PageHeader
        title="Manage Questions Bank"
        subtitle="Manage questions, format new statement or match pairs types, and perform bulk uploads"
        actions={
          <>
            <button
              onClick={() => {
                setBulkJson('');
                setBulkModalOpen(true);
              }}
              className="inline-flex items-center rounded-lg bg-white border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              <Upload className="h-4 w-4 mr-1.5" /> Bulk Add Questions
            </button>
            <button
              onClick={() => navigate('/admin/questions/new')}
              className="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-primary-mid transition cursor-pointer"
            >
              <Plus className="h-4 w-4 mr-1.5" /> Add Question
            </button>
          </>
        }
      />

      {/* Filter Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <select
          value={filterSubject}
          onChange={(e) => setFilterSubject(e.target.value)}
          className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-hidden"
        >
          <option value="">Filter by Subject (All)</option>
          {masterSubjects.map(s => (
            <option key={s.id} value={s.name}>{s.name}</option>
          ))}
        </select>

        <SearchInput placeholder="Search questions..." onChange={setSearch} />
      </div>

      <DataTable columns={columns} data={data?.data} loading={isLoading} page={page} />
      <Pagination
        page={page}
        totalPages={data?.totalPages || 1}
        hasNext={data?.hasNext || false}
        hasPrev={data?.hasPrev || false}
        onPageChange={setPage}
      />

      {/* Bulk Upload Modal */}
      <Modal isOpen={bulkModalOpen} onClose={() => setBulkModalOpen(false)} title="Bulk Upload Questions">
        <div className="space-y-4 text-left">
          
          <p className="text-xs text-slate-500">
            Paste a JSON array containing your questions. Supports MCQ, Statement-based, and Match-the-Pairs formats:
            <code className="block mt-2 bg-slate-100 p-2 rounded text-[10px] whitespace-pre overflow-x-auto text-slate-700">
{`[
  {
    "subject": "Maths",
    "categoryType": "easy",
    "questionType": "mcq",
    "questionText_en": "What is 2+2?",
    "options": [
      {"key": "A", "text_en": "3"},
      {"key": "B", "text_en": "4"}
    ],
    "correctOption": "B"
  },
  {
    "subject": "Chemistry",
    "categoryType": "medium",
    "questionType": "statement",
    "questionText_en": "Consider the following statements regarding Ozone:",
    "statements": [
      {"text_en": "Ozone is triatomic oxygen."},
      {"text_en": "Ozone layer lies in Stratosphere."}
    ],
    "options": [
      {"key": "A", "text_en": "Both statements are correct"},
      {"key": "B", "text_en": "Only Statement 1 is correct"}
    ],
    "correctOption": "A"
  }
]`}
            </code>
          </p>

          <FormField label="JSON Content" required>
            <textarea
              rows={8}
              value={bulkJson}
              onChange={(e) => setBulkJson(e.target.value)}
              placeholder="Paste JSON array here..."
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono focus:outline-hidden"
            />
          </FormField>

          <div className="flex justify-end space-x-2 border-t border-slate-100 pt-4 mt-6">
            <button
              type="button"
              onClick={() => setBulkModalOpen(false)}
              className="px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleBulkUpload}
              className="px-4 py-2 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-primary-mid transition cursor-pointer"
            >
              Upload Questions
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        message="Are you sure you want to delete this question?"
        onConfirm={handleDelete}
      />
    </div>
  );
}
