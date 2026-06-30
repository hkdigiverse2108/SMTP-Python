import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { usePagination } from '@/hooks/usePagination';
import { create, update, remove, getById } from '@/api/common';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, Column } from '@/components/common/DataTable';
import { Pagination } from '@/components/common/Pagination';
import { Modal } from '@/components/common/Modal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FormField } from '@/components/common/FormField';
import { Plus, Edit2, Trash2, ArrowLeft, Upload, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast, Toaster } from 'sonner';

const schema = z.object({
  subject: z.string().min(2, { message: 'Subject is required' }),
  categoryType: z.enum(['easy', 'medium', 'hard']),
  questionType: z.enum(['mcq', 'statement', 'pairs']),
  questionText_en: z.string().min(5, { message: 'Question English text is required' }),
  questionText_gu: z.string().optional().or(z.literal('')),
  optionA_en: z.string().min(1, { message: 'Option A English is required' }),
  optionA_gu: z.string().optional().or(z.literal('')),
  optionB_en: z.string().min(1, { message: 'Option B English is required' }),
  optionB_gu: z.string().optional().or(z.literal('')),
  optionC_en: z.string().min(1, { message: 'Option C English is required' }),
  optionC_gu: z.string().optional().or(z.literal('')),
  optionD_en: z.string().min(1, { message: 'Option D English is required' }),
  optionD_gu: z.string().optional().or(z.literal('')),
  correctOption: z.enum(['A', 'B', 'C', 'D']),
});

type FormData = z.infer<typeof schema>;

interface StatementItem {
  text_en: string;
  text_gu?: string;
}

interface MatchColumnItem {
  key: string;
  text_en: string;
  text_gu?: string;
}

interface QuestionItem {
  id: string;
  examId: string;
  subject: string;
  categoryType: 'easy' | 'medium' | 'hard';
  questionType: 'mcq' | 'statement' | 'pairs';
  questionText_en: string;
  questionText_gu?: string;
  statements?: StatementItem[];
  matchColumnL?: MatchColumnItem[];
  matchColumnR?: MatchColumnItem[];
  options: { key: string; text_en: string; text_gu?: string }[];
  correctOption: string;
}

export function Questions() {
  const { examId } = useParams<{ examId: string }>();
  const [exam, setExam] = useState<any>(null);
  const [examTitle, setExamTitle] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<QuestionItem | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [bulkJson, setBulkJson] = useState('');

  // Dynamic fields for new question types
  const [statements, setStatements] = useState<StatementItem[]>([{ text_en: '', text_gu: '' }]);
  const [matchColumnL, setMatchColumnL] = useState<MatchColumnItem[]>([{ key: '1', text_en: '', text_gu: '' }]);
  const [matchColumnR, setMatchColumnR] = useState<MatchColumnItem[]>([{ key: 'P', text_en: '', text_gu: '' }]);

  const { data, page, setPage, totalPages, hasNext, hasPrev, search, setSearch, refetch, isLoading } = 
    usePagination('/questions', 10, { examId });

  const { register, handleSubmit, formState: { errors }, reset, setValue, watch } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const questionType = watch('questionType');

  // Fetch exam details
  useEffect(() => {
    if (examId) {
      getById('/exams', examId)
        .then((res) => {
          setExam(res.data.data);
          setExamTitle(res.data.data.title);
        })
        .catch((err) => console.error(err));
    }
  }, [examId]);

  const handleOpenCreate = () => {
    setEditingQuestion(null);
    reset({
      subject: '',
      categoryType: 'easy',
      questionType: 'mcq',
      questionText_en: '',
      questionText_gu: '',
      optionA_en: '',
      optionA_gu: '',
      optionB_en: '',
      optionB_gu: '',
      optionC_en: '',
      optionC_gu: '',
      optionD_en: '',
      optionD_gu: '',
      correctOption: 'A',
    });
    setStatements([{ text_en: '', text_gu: '' }]);
    setMatchColumnL([{ key: '1', text_en: '', text_gu: '' }]);
    setMatchColumnR([{ key: 'P', text_en: '', text_gu: '' }]);
    setModalOpen(true);
  };

  const handleOpenEdit = (q: QuestionItem) => {
    setEditingQuestion(q);
    setValue('subject', q.subject);
    setValue('categoryType', q.categoryType);
    setValue('questionType', q.questionType || 'mcq');
    setValue('questionText_en', q.questionText_en);
    setValue('questionText_gu', q.questionText_gu || '');
    
    // Map options
    const optA = q.options.find(o => o.key === 'A');
    const optB = q.options.find(o => o.key === 'B');
    const optC = q.options.find(o => o.key === 'C');
    const optD = q.options.find(o => o.key === 'D');

    setValue('optionA_en', optA?.text_en || '');
    setValue('optionA_gu', optA?.text_gu || '');
    setValue('optionB_en', optB?.text_en || '');
    setValue('optionB_gu', optB?.text_gu || '');
    setValue('optionC_en', optC?.text_en || '');
    setValue('optionC_gu', optC?.text_gu || '');
    setValue('optionD_en', optD?.text_en || '');
    setValue('optionD_gu', optD?.text_gu || '');

    setValue('correctOption', q.correctOption as any);

    // Set dynamic fields
    if (q.statements && q.statements.length > 0) {
      setStatements(q.statements.map(s => ({ text_en: s.text_en, text_gu: s.text_gu || '' })));
    } else {
      setStatements([{ text_en: '', text_gu: '' }]);
    }

    if (q.matchColumnL && q.matchColumnL.length > 0) {
      setMatchColumnL(q.matchColumnL.map(item => ({ key: item.key, text_en: item.text_en, text_gu: item.text_gu || '' })));
    } else {
      setMatchColumnL([{ key: '1', text_en: '', text_gu: '' }]);
    }

    if (q.matchColumnR && q.matchColumnR.length > 0) {
      setMatchColumnR(q.matchColumnR.map(item => ({ key: item.key, text_en: item.text_en, text_gu: item.text_gu || '' })));
    } else {
      setMatchColumnR([{ key: 'P', text_en: '', text_gu: '' }]);
    }

    setModalOpen(true);
  };

  // Statement helpers
  const addStatement = () => {
    setStatements(prev => [...prev, { text_en: '', text_gu: '' }]);
  };
  const removeStatement = (idx: number) => {
    setStatements(prev => prev.filter((_, i) => i !== idx));
  };
  const updateStatement = (idx: number, field: keyof StatementItem, value: string) => {
    setStatements(prev => prev.map((s, i) => i === idx ? { ...s, [field]: value } : s));
  };

  // Match column helpers
  const addMatchColumnL = () => {
    setMatchColumnL(prev => [...prev, { key: String(prev.length + 1), text_en: '', text_gu: '' }]);
  };
  const removeMatchColumnL = (idx: number) => {
    setMatchColumnL(prev => prev.filter((_, i) => i !== idx));
  };
  const updateMatchColumnL = (idx: number, field: keyof MatchColumnItem, value: string) => {
    setMatchColumnL(prev => prev.map((item, i) => i === idx ? { ...item, [field]: value } : item));
  };

  const addMatchColumnR = () => {
    const keys = ['P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'];
    setMatchColumnR(prev => [...prev, { key: keys[prev.length] || String(prev.length + 1), text_en: '', text_gu: '' }]);
  };
  const removeMatchColumnR = (idx: number) => {
    setMatchColumnR(prev => prev.filter((_, i) => i !== idx));
  };
  const updateMatchColumnR = (idx: number, field: keyof MatchColumnItem, value: string) => {
    setMatchColumnR(prev => prev.map((item, i) => i === idx ? { ...item, [field]: value } : item));
  };

  const onSubmit = async (formData: FormData) => {
    setSubmitLoading(true);
    const options = [
      { key: 'A', text_en: formData.optionA_en, text_gu: formData.optionA_gu || undefined },
      { key: 'B', text_en: formData.optionB_en, text_gu: formData.optionB_gu || undefined },
      { key: 'C', text_en: formData.optionC_en, text_gu: formData.optionC_gu || undefined },
      { key: 'D', text_en: formData.optionD_en, text_gu: formData.optionD_gu || undefined },
    ];

    const body: any = {
      examId,
      subject: formData.subject,
      categoryType: formData.categoryType,
      questionType: formData.questionType,
      questionText_en: formData.questionText_en,
      questionText_gu: formData.questionText_gu || undefined,
      options,
      correctOption: formData.correctOption,
    };

    if (formData.questionType === 'statement') {
      const validStatements = statements
        .filter(s => s.text_en.trim() !== '')
        .map(s => ({ text_en: s.text_en, text_gu: s.text_gu || undefined }));
      if (validStatements.length === 0) {
        toast.error('At least one statement is required for statement-based questions');
        setSubmitLoading(false);
        return;
      }
      body.statements = validStatements;
    }

    if (formData.questionType === 'pairs') {
      const validL = matchColumnL
        .filter(item => item.text_en.trim() !== '')
        .map(item => ({ key: item.key, text_en: item.text_en, text_gu: item.text_gu || undefined }));
      const validR = matchColumnR
        .filter(item => item.text_en.trim() !== '')
        .map(item => ({ key: item.key, text_en: item.text_en, text_gu: item.text_gu || undefined }));
      if (validL.length === 0 || validR.length === 0) {
        toast.error('Both match columns must have at least one valid item');
        setSubmitLoading(false);
        return;
      }
      body.matchColumnL = validL;
      body.matchColumnR = validR;
    }

    try {
      if (editingQuestion) {
        await update('/questions', editingQuestion.id, body);
        toast.success('Question updated successfully');
      } else {
        await create('/questions', body);
        toast.success('Question added successfully');
      }
      refetch();
      setModalOpen(false);
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Failed to save question');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await remove('/questions', deleteId);
      toast.success('Question deleted');
      refetch();
    } catch (e: any) {
      toast.error('Failed to delete question');
    }
  };

  const handleBulkUpload = async () => {
    try {
      const parsed = JSON.parse(bulkJson);
      if (!Array.isArray(parsed)) {
        throw new Error('JSON must be an array of questions');
      }
      // Inject examId
      const formatted = parsed.map((item: any) => ({
        ...item,
        examId
      }));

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
      <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 mb-2">
        <Link to="/admin/exams" className="hover:text-primary transition flex items-center">
          <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Back to Exams
        </Link>
      </div>
      
      <PageHeader
        title={`Questions Bank: ${examTitle || 'Loading...'}`}
        subtitle="Manage questions bank, set multiple choice options, and perform bulk uploads using JSON format"
        actions={
          <>
            <button
              onClick={() => setBulkModalOpen(true)}
              className="inline-flex items-center rounded-lg bg-white border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <Upload className="h-4 w-4 mr-1.5" /> Bulk Upload JSON
            </button>
            <button
              onClick={handleOpenCreate}
              className="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-primary-mid transition"
            >
              <Plus className="h-4 w-4 mr-1.5" /> Add Question
            </button>
          </>
        }
      />

      <DataTable columns={columns} data={data?.data} loading={isLoading} page={page} />
      <Pagination
        page={page}
        totalPages={data?.totalPages || 1}
        hasNext={data?.hasNext || false}
        hasPrev={data?.hasPrev || false}
        onPageChange={setPage}
      />

      {/* Form Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingQuestion ? 'Edit Question' : 'Add Question'}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Subject" error={errors.subject?.message} required>
              {exam?.subjectDistribution && Object.keys(exam.subjectDistribution).length > 0 ? (
                <select
                  {...register('subject')}
                  className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
                >
                  <option value="">Select Configured Subject</option>
                  {Object.keys(exam.subjectDistribution).map(subj => (
                    <option key={subj} value={subj}>{subj}</option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  {...register('subject')}
                  placeholder="e.g. Mathematics"
                  className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
                />
              )}
            </FormField>

            <FormField label="Difficulty Level" error={errors.categoryType?.message} required>
              <select
                {...register('categoryType')}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-hidden"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </FormField>
          </div>

          <FormField label="Question Type" error={errors.questionType?.message} required>
            <select
              {...register('questionType')}
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-hidden"
            >
              <option value="mcq">Standard MCQ</option>
              <option value="statement">Statement-based</option>
              <option value="pairs">Match-the-Pairs</option>
            </select>
          </FormField>

          <FormField label="Question Text (English)" error={errors.questionText_en?.message} required>
            <textarea
              rows={2}
              {...register('questionText_en')}
              placeholder={questionType === 'statement' ? 'e.g. Consider the following statements:' : questionType === 'pairs' ? 'e.g. Match the following:' : 'Enter question text'}
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden"
            />
          </FormField>

          <FormField label="Question Text (Gujarati - Optional)" error={errors.questionText_gu?.message}>
            <textarea
              rows={2}
              {...register('questionText_gu')}
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden"
            />
          </FormField>

          {/* Statement-based dynamic fields */}
          {questionType === 'statement' && (
            <div className="space-y-3 bg-amber-50/50 p-4 rounded-xl border border-amber-100">
              <p className="text-xs font-bold text-amber-700 uppercase tracking-wider">Statements</p>
              {statements.map((s, idx) => (
                <div key={idx} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-500 w-20">Statement {idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => removeStatement(idx)}
                      className="p-1 text-slate-400 hover:text-danger transition"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="English text"
                      value={s.text_en}
                      onChange={(e) => updateStatement(idx, 'text_en', e.target.value)}
                      className="block w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Gujarati text"
                      value={s.text_gu}
                      onChange={(e) => updateStatement(idx, 'text_gu', e.target.value)}
                      className="block w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={addStatement}
                className="inline-flex items-center text-xs font-semibold text-amber-700 hover:text-amber-800 transition"
              >
                <Plus className="h-3.5 w-3.5 mr-1" /> Add Statement
              </button>
            </div>
          )}

          {/* Match-the-Pairs dynamic fields */}
          {questionType === 'pairs' && (
            <div className="space-y-3 bg-violet-50/50 p-4 rounded-xl border border-violet-100">
              <p className="text-xs font-bold text-violet-700 uppercase tracking-wider">Match the Pairs</p>
              
              {/* Column L */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-600">Left Column</p>
                {matchColumnL.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded bg-violet-100 text-violet-700 flex items-center justify-center text-xs font-bold">{item.key}</span>
                    <input
                      type="text"
                      placeholder="English text"
                      value={item.text_en}
                      onChange={(e) => updateMatchColumnL(idx, 'text_en', e.target.value)}
                      className="flex-1 px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Gujarati"
                      value={item.text_gu}
                      onChange={(e) => updateMatchColumnL(idx, 'text_gu', e.target.value)}
                      className="w-24 px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => removeMatchColumnL(idx)}
                      className="p-1 text-slate-400 hover:text-danger transition"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addMatchColumnL}
                  className="inline-flex items-center text-xs font-semibold text-violet-700 hover:text-violet-800 transition"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" /> Add Left Item
                </button>
              </div>

              {/* Column R */}
              <div className="space-y-2 border-t border-violet-100 pt-2">
                <p className="text-xs font-semibold text-slate-600">Right Column</p>
                {matchColumnR.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded bg-violet-100 text-violet-700 flex items-center justify-center text-xs font-bold">{item.key}</span>
                    <input
                      type="text"
                      placeholder="English text"
                      value={item.text_en}
                      onChange={(e) => updateMatchColumnR(idx, 'text_en', e.target.value)}
                      className="flex-1 px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Gujarati"
                      value={item.text_gu}
                      onChange={(e) => updateMatchColumnR(idx, 'text_gu', e.target.value)}
                      className="w-24 px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => removeMatchColumnR(idx)}
                      className="p-1 text-slate-400 hover:text-danger transition"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addMatchColumnR}
                  className="inline-flex items-center text-xs font-semibold text-violet-700 hover:text-violet-800 transition"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" /> Add Right Item
                </button>
              </div>
            </div>
          )}

          {/* Options grid - always shown */}
          <div className="space-y-3 bg-slate-50/50 p-4 rounded-xl border border-slate-100">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">MCQ Options</p>
            
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Option A (English)" error={errors.optionA_en?.message} required>
                <input type="text" {...register('optionA_en')} className="block w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs" />
              </FormField>
              <FormField label="Option A (Gujarati)">
                <input type="text" {...register('optionA_gu')} className="block w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs" />
              </FormField>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField label="Option B (English)" error={errors.optionB_en?.message} required>
                <input type="text" {...register('optionB_en')} className="block w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs" />
              </FormField>
              <FormField label="Option B (Gujarati)">
                <input type="text" {...register('optionB_gu')} className="block w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs" />
              </FormField>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField label="Option C (English)" error={errors.optionC_en?.message} required>
                <input type="text" {...register('optionC_en')} className="block w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs" />
              </FormField>
              <FormField label="Option C (Gujarati)">
                <input type="text" {...register('optionC_gu')} className="block w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs" />
              </FormField>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField label="Option D (English)" error={errors.optionD_en?.message} required>
                <input type="text" {...register('optionD_en')} className="block w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs" />
              </FormField>
              <FormField label="Option D (Gujarati)">
                <input type="text" {...register('optionD_gu')} className="block w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs" />
              </FormField>
            </div>
          </div>

          <FormField label="Correct Option" error={errors.correctOption?.message} required>
            <select
              {...register('correctOption')}
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-hidden"
            >
              <option value="A">Option A</option>
              <option value="B">Option B</option>
              <option value="C">Option C</option>
              <option value="D">Option D</option>
            </select>
          </FormField>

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
              disabled={submitLoading}
              className="px-4 py-2 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-primary-mid transition disabled:opacity-40"
            >
              {submitLoading ? 'Saving...' : 'Save Question'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Bulk Upload Modal */}
      <Modal isOpen={bulkModalOpen} onClose={() => setBulkModalOpen(false)} title="Bulk Upload Questions">
        <div className="space-y-4">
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
  },
  {
    "subject": "Biology",
    "categoryType": "hard",
    "questionType": "pairs",
    "questionText_en": "Match the following organs with their systems:",
    "matchColumnL": [
      {"key": "1", "text_en": "Heart"},
      {"key": "2", "text_en": "Kidney"}
    ],
    "matchColumnR": [
      {"key": "P", "text_en": "Excretory System"},
      {"key": "Q", "text_en": "Circulatory System"}
    ],
    "options": [
      {"key": "A", "text_en": "1-Q, 2-P"},
      {"key": "B", "text_en": "1-P, 2-Q"}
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
              className="px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleBulkUpload}
              className="px-4 py-2 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-primary-mid transition"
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
        message="Are you sure you want to delete this question from the exam?"
        onConfirm={handleDelete}
      />
    </div>
  );
}
