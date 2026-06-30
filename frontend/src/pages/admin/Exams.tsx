import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePagination } from '@/hooks/usePagination';
import { create, update, remove, getList } from '@/api/common';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, Column } from '@/components/common/DataTable';
import { Pagination } from '@/components/common/Pagination';
import { SearchInput } from '@/components/common/SearchInput';
import { Modal } from '@/components/common/Modal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FormField } from '@/components/common/FormField';
import { Badge } from '@/components/common/Badge';
import { Plus, Edit2, Trash2, HelpCircle, Eye, EyeOff, X, ToggleLeft, ToggleRight } from 'lucide-react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast, Toaster } from 'sonner';
import dayjs from 'dayjs';
import { DateTimePicker } from '@/components/common/DateTimePicker';

const schema = z.object({
  title: z.string().min(2, { message: 'Exam title is required' }),
  type: z.enum(['mock', 'main']),
  fee: z.coerce.number().min(0, { message: 'Fee must be 0 or more' }),
  startDate: z.string().min(1, { message: 'Start date is required' }),
  endDate: z.string().min(1, { message: 'End date is required' }),
  totalQuestions: z.coerce.number().min(1, { message: 'Must have at least 1 question' }),
  positiveMark: z.coerce.number().min(0.1, { message: 'Positive mark is required' }),
  negativeMark: z.coerce.number().min(0, { message: 'Negative mark must be 0 or more' }),
  language: z.enum(['en', 'gu', 'both']),
});

type FormData = z.infer<typeof schema>;

interface ExamItem {
  id: string;
  title: string;
  type: 'mock' | 'main';
  fee: number;
  startDate: string;
  endDate: string;
  totalQuestions: number;
  positiveMark: number;
  negativeMark: number;
  language: 'en' | 'gu' | 'both';
  isResultPublished: boolean;
  subjectDistribution?: Record<string, number> | null;
}

interface SubjectDistEntry {
  subject: string;
  count: number;
}

export function Exams() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<ExamItem | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [useDistribution, setUseDistribution] = useState(false);
  const [subjectEntries, setSubjectEntries] = useState<SubjectDistEntry[]>([{ subject: '', count: 0 }]);
  const [distError, setDistError] = useState<string | null>(null);
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState<{ id: string; name: string }[]>([]);

  // Fetch master subjects
  useEffect(() => {
    getList('/subjects', { all: true })
      .then(res => setSubjects(res.data.data))
      .catch(err => console.error(err));
  }, []);

  const { data, page, setPage, setSearch, refetch, isLoading } = 
    usePagination('/exams', 10);

  const { register, handleSubmit, formState: { errors }, reset, setValue, control, watch } = useForm<FormData>({
    resolver: zodResolver(schema) as any,
  });

  const totalQuestions = watch('totalQuestions');

  // Validate distribution whenever entries or totalQuestions change
  useEffect(() => {
    if (!useDistribution) {
      setDistError(null);
      return;
    }
    const validEntries = subjectEntries.filter(e => e.subject.trim() !== '');
    if (validEntries.length === 0) return;
    const sum = validEntries.reduce((acc, e) => acc + (Number(e.count) || 0), 0);
    if (sum !== Number(totalQuestions)) {
      setDistError(`Distribution sum (${sum}) must equal Total Questions (${totalQuestions || 0})`);
    } else {
      setDistError(null);
    }
  }, [subjectEntries, totalQuestions, useDistribution]);

  const handleOpenCreate = () => {
    setEditingExam(null);
    setUseDistribution(false);
    setSubjectEntries([{ subject: '', count: 0 }]);
    setDistError(null);
    reset({
      title: '',
      type: 'mock',
      fee: 0,
      startDate: '',
      endDate: '',
      totalQuestions: 10,
      positiveMark: 1.0,
      negativeMark: 0.0,
      language: 'en',
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (exam: ExamItem) => {
    setEditingExam(exam);
    setValue('title', exam.title);
    setValue('type', exam.type);
    setValue('fee', exam.fee);
    setValue('startDate', dayjs(exam.startDate).format('YYYY-MM-DDTHH:mm'));
    setValue('endDate', dayjs(exam.endDate).format('YYYY-MM-DDTHH:mm'));
    setValue('totalQuestions', exam.totalQuestions);
    setValue('positiveMark', exam.positiveMark);
    setValue('negativeMark', exam.negativeMark);
    setValue('language', exam.language);
    
    if (exam.subjectDistribution && Object.keys(exam.subjectDistribution).length > 0) {
      setUseDistribution(true);
      setSubjectEntries(
        Object.entries(exam.subjectDistribution).map(([subject, count]) => ({ subject, count: Number(count) }))
      );
    } else {
      setUseDistribution(false);
      setSubjectEntries([{ subject: '', count: 0 }]);
    }
    setDistError(null);
    setModalOpen(true);
  };

  const addSubjectEntry = () => {
    setSubjectEntries(prev => [...prev, { subject: '', count: 0 }]);
  };

  const removeSubjectEntry = (idx: number) => {
    setSubjectEntries(prev => prev.filter((_, i) => i !== idx));
  };

  const updateSubjectEntry = (idx: number, field: keyof SubjectDistEntry, value: string | number) => {
    setSubjectEntries(prev =>
      prev.map((entry, i) => (i === idx ? { ...entry, [field]: value } : entry))
    );
  };

  const onSubmit = async (formData: FormData) => {
    if (useDistribution && distError) {
      toast.error(distError);
      return;
    }

    setSubmitLoading(true);
    // Parse dates to UTC format
    const body: any = {
      ...formData,
      startDate: new Date(formData.startDate).toISOString(),
      endDate: new Date(formData.endDate).toISOString(),
    };

    if (useDistribution) {
      const distribution: Record<string, number> = {};
      subjectEntries.forEach(e => {
        if (e.subject.trim()) {
          distribution[e.subject.trim()] = Number(e.count) || 0;
        }
      });
      if (Object.keys(distribution).length > 0) {
        body.subjectDistribution = distribution;
      }
    } else {
      body.subjectDistribution = null;
    }

    try {
      if (editingExam) {
        await update('/exams', editingExam.id, body);
        toast.success('Exam updated successfully');
      } else {
        await create('/exams', body);
        toast.success('Exam created successfully');
      }
      refetch();
      setModalOpen(false);
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Failed to save exam details');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await remove('/exams', deleteId);
      toast.success('Exam deleted');
      refetch();
    } catch (e: any) {
      toast.error('Failed to delete exam');
    }
  };

  const handleToggleResult = async (exam: ExamItem) => {
    try {
      await update(`/exams/${exam.id}/toggle-result`, '', {});
      toast.success(`Result published status toggled`);
      refetch();
    } catch (e: any) {
      toast.error('Failed to toggle result status');
    }
  };

  const columns: Column<ExamItem>[] = [
    { key: 'title', header: 'Exam Title' },
    {
      key: 'type',
      header: 'Type',
      render: (row) => <Badge label={row.type.toUpperCase()} variant={row.type === 'main' ? 'primary' : 'info'} />
    },
    {
      key: 'fee',
      header: 'Fee',
      render: (row) => row.fee === 0 ? 'Free' : `₹${row.fee}`
    },
    {
      key: 'dates',
      header: 'Schedule',
      render: (row) => `${dayjs(row.startDate).format('DD MMM, hh:mm A')} to ${dayjs(row.endDate).format('DD MMM, hh:mm A')}`
    },
    {
      key: 'distribution',
      header: 'Distribution',
      render: (row) => {
        if (!row.subjectDistribution || Object.keys(row.subjectDistribution).length === 0) {
          return <span className="text-xs text-slate-400">Random</span>;
        }
        return (
          <div className="flex flex-wrap gap-1">
            {Object.entries(row.subjectDistribution).map(([subj, count]) => (
              <span key={subj} className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-primary-light text-primary border border-primary/10">
                {subj}: {count}
              </span>
            ))}
          </div>
        );
      }
    },
    {
      key: 'result',
      header: 'Results',
      render: (row) => (
        <button
          onClick={() => handleToggleResult(row)}
          className={`inline-flex items-center px-2 py-1 rounded text-xs font-semibold border transition ${
            row.isResultPublished
              ? 'bg-emerald-50 text-emerald-700 border-emerald-250 hover:bg-emerald-100'
              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
          }`}
        >
          {row.isResultPublished ? (
            <><Eye className="h-3.5 w-3.5 mr-1" /> Published</>
          ) : (
            <><EyeOff className="h-3.5 w-3.5 mr-1" /> Private</>
          )}
        </button>
      )
    },
    {
      key: 'questions',
      header: 'Questions',
      render: (row) => (
        <button
          onClick={() => navigate(`/admin/exams/${row.id}/questions`)}
          className="inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-primary-light text-primary hover:bg-primary/10 border border-primary/15 transition cursor-pointer"
        >
          <HelpCircle className="h-3.5 w-3.5 mr-1" /> Manage Questions
        </button>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex space-x-2">
          <button
            onClick={() => handleOpenEdit(row)}
            className="p-1 rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
          >
            <Edit2 className="h-4 w-4" />
          </button>
          <button
            onClick={() => setDeleteId(row.id)}
            className="p-1 rounded-md text-danger hover:bg-danger-bg transition"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Toaster position="top-right" richColors />
      <PageHeader
        title="Manage Competitive Exams"
        subtitle="Configure new exams, positive/negative marking metrics, fees, and toggle results publishing"
        actions={
          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-primary-mid transition"
          >
            <Plus className="h-4 w-4 mr-1.5" /> Create Exam
          </button>
        }
      />

      <div className="flex justify-between items-center mb-4">
        <SearchInput placeholder="Search exams..." onChange={setSearch} />
      </div>

      <DataTable columns={columns} data={data?.data} loading={isLoading} page={page} />
      <Pagination
        page={page}
        totalPages={data?.totalPages || 1}
        hasNext={data?.hasNext || false}
        hasPrev={data?.hasPrev || false}
        onPageChange={setPage}
      />

      {/* Form Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingExam ? 'Edit Exam configuration' : 'Configure New Exam'}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormField label="Exam Title" error={errors.title?.message} required>
            <input
              type="text"
              {...register('title')}
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
            />
          </FormField>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Exam Type" error={errors.type?.message} required>
              <select
                {...register('type')}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-hidden focus:border-primary-mid"
              >
                <option value="mock">Mock Test</option>
                <option value="main">Main competitive</option>
              </select>
            </FormField>

            <FormField label="Exam Fee (₹)" error={errors.fee?.message} required>
              <input
                type="number"
                {...register('fee')}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Start Date/Time" error={errors.startDate?.message} required>
              <Controller
                control={control}
                name="startDate"
                render={({ field }) => (
                  <DateTimePicker
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </FormField>

            <FormField label="End Date/Time" error={errors.endDate?.message} required>
              <Controller
                control={control}
                name="endDate"
                render={({ field }) => (
                  <DateTimePicker
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <FormField label="Total Questions" error={errors.totalQuestions?.message} required>
              <input
                type="number"
                {...register('totalQuestions')}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden"
              />
            </FormField>

            <FormField label="Positive Mark" error={errors.positiveMark?.message} required>
              <input
                type="number"
                step="0.1"
                {...register('positiveMark')}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden"
              />
            </FormField>

            <FormField label="Negative Mark" error={errors.negativeMark?.message} required>
              <input
                type="number"
                step="0.1"
                {...register('negativeMark')}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden"
              />
            </FormField>
          </div>

          <FormField label="Language Mode" error={errors.language?.message} required>
            <select
              {...register('language')}
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-hidden"
            >
              <option value="en">English Only</option>
              <option value="gu">Gujarati Only</option>
              <option value="both">Both (En + Gu)</option>
            </select>
          </FormField>

          {/* Subject Distribution Toggle */}
          <div className="border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-semibold text-slate-900">Subject-wise Distribution</h4>
                <p className="text-xs text-slate-500">Allocate questions per subject. Falls back to random if disabled.</p>
              </div>
              <button
                type="button"
                onClick={() => setUseDistribution(prev => !prev)}
                className="text-primary hover:text-primary-mid transition"
              >
                {useDistribution ? (
                  <ToggleRight className="h-6 w-6" />
                ) : (
                  <ToggleLeft className="h-6 w-6 text-slate-400" />
                )}
              </button>
            </div>

            {useDistribution && (
              <div className="space-y-2">
                {subjectEntries.map((entry, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <select
                      value={entry.subject}
                      onChange={(e) => updateSubjectEntry(idx, 'subject', e.target.value)}
                      className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
                    >
                      <option value="">Select Subject</option>
                      {subjects.map(s => (
                        <option key={s.id} value={s.name}>{s.name}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      placeholder="Count"
                      min={0}
                      value={entry.count}
                      onChange={(e) => updateSubjectEntry(idx, 'count', e.target.value)}
                      className="w-20 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid"
                    />
                    <button
                      type="button"
                      onClick={() => removeSubjectEntry(idx)}
                      className="p-2 text-slate-400 hover:text-danger hover:bg-danger-bg rounded-lg transition"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addSubjectEntry}
                  className="inline-flex items-center text-xs font-semibold text-primary hover:text-primary-mid transition"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" /> Add Subject
                </button>
                {distError && (
                  <p className="text-xs text-danger font-medium">{distError}</p>
                )}
              </div>
            )}
          </div>

          <div className="flex justify-end space-x-2 border-t border-slate-100 pt-4 mt-6">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitLoading || (useDistribution && !!distError)}
              className="px-4 py-2 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-primary-mid transition disabled:opacity-40"
            >
              {submitLoading ? 'Saving...' : 'Save Exam'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        message="Are you sure you want to delete this exam? All student results, rankings, and attempts associated with this exam will be lost."
        onConfirm={handleDelete}
      />
    </div>
  );
}
