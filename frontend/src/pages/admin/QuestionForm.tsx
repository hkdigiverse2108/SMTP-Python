import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { create, update, getById, getList } from '@/api/common';
import { PageHeader } from '@/components/common/PageHeader';
import { FormField } from '@/components/common/FormField';
import { ArrowLeft, Plus, X } from 'lucide-react';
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

export function QuestionForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = !!id;

  const [loading, setLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [masterSubjects, setMasterSubjects] = useState<{ id: string; name: string }[]>([]);

  // Dynamic fields
  const [statements, setStatements] = useState<StatementItem[]>([{ text_en: '', text_gu: '' }]);
  const [matchColumnL, setMatchColumnL] = useState<MatchColumnItem[]>([{ key: '1', text_en: '', text_gu: '' }]);
  const [matchColumnR, setMatchColumnR] = useState<MatchColumnItem[]>([{ key: 'P', text_en: '', text_gu: '' }]);

  const { register, handleSubmit, formState: { errors }, reset, setValue, watch } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      categoryType: 'easy',
      questionType: 'mcq',
      correctOption: 'A',
      questionText_gu: '',
      optionA_gu: '',
      optionB_gu: '',
      optionC_gu: '',
      optionD_gu: '',
    }
  });

  const questionType = watch('questionType');

  // Load master subjects
  useEffect(() => {
    getList('/subjects', { all: true })
      .then(res => setMasterSubjects(res.data.data))
      .catch(err => console.error(err));
  }, []);

  // Fetch question details if in Edit Mode
  useEffect(() => {
    if (isEditMode) {
      setLoading(true);
      getById('/questions', id)
        .then((res) => {
          const q = res.data.data;
          setValue('subject', q.subject);
          setValue('categoryType', q.categoryType);
          setValue('questionType', q.questionType || 'mcq');
          setValue('questionText_en', q.questionText_en);
          setValue('questionText_gu', q.questionText_gu || '');

          const optA = q.options?.find((o: any) => o.key === 'A');
          const optB = q.options?.find((o: any) => o.key === 'B');
          const optC = q.options?.find((o: any) => o.key === 'C');
          const optD = q.options?.find((o: any) => o.key === 'D');

          setValue('optionA_en', optA?.text_en || '');
          setValue('optionA_gu', optA?.text_gu || '');
          setValue('optionB_en', optB?.text_en || '');
          setValue('optionB_gu', optB?.text_gu || '');
          setValue('optionC_en', optC?.text_en || '');
          setValue('optionC_gu', optC?.text_gu || '');
          setValue('optionD_en', optD?.text_en || '');
          setValue('optionD_gu', optD?.text_gu || '');

          setValue('correctOption', q.correctOption as any);

          if (q.statements && q.statements.length > 0) {
            setStatements(q.statements.map((s: any) => ({ text_en: s.text_en, text_gu: s.text_gu || '' })));
          }
          if (q.matchColumnL && q.matchColumnL.length > 0) {
            setMatchColumnL(q.matchColumnL.map((item: any) => ({ key: item.key, text_en: item.text_en, text_gu: item.text_gu || '' })));
          }
          if (q.matchColumnR && q.matchColumnR.length > 0) {
            setMatchColumnR(q.matchColumnR.map((item: any) => ({ key: item.key, text_en: item.text_en, text_gu: item.text_gu || '' })));
          }
        })
        .catch((err) => {
          toast.error('Failed to load question details');
          console.error(err);
        })
        .finally(() => setLoading(false));
    }
  }, [id, isEditMode, setValue]);

  // Dynamic field helpers
  const addStatement = () => setStatements(prev => [...prev, { text_en: '', text_gu: '' }]);
  const removeStatement = (idx: number) => setStatements(prev => prev.filter((_, i) => i !== idx));
  const updateStatement = (idx: number, field: keyof StatementItem, value: string) => {
    setStatements(prev => prev.map((s, i) => i === idx ? { ...s, [field]: value } : s));
  };

  const addMatchColumnL = () => {
    setMatchColumnL(prev => [...prev, { key: String(prev.length + 1), text_en: '', text_gu: '' }]);
  };
  const removeMatchColumnL = (idx: number) => setMatchColumnL(prev => prev.filter((_, i) => i !== idx));
  const updateMatchColumnL = (idx: number, field: keyof MatchColumnItem, value: string) => {
    setMatchColumnL(prev => prev.map((item, i) => i === idx ? { ...item, [field]: value } : item));
  };

  const addMatchColumnR = () => {
    const keys = ['P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'];
    setMatchColumnR(prev => [...prev, { key: keys[prev.length] || String(prev.length + 1), text_en: '', text_gu: '' }]);
  };
  const removeMatchColumnR = (idx: number) => setMatchColumnR(prev => prev.filter((_, i) => i !== idx));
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
      if (isEditMode) {
        await update('/questions', id, body);
        toast.success('Question updated successfully');
      } else {
        await create('/questions', body);
        toast.success('Question added successfully');
      }
      setTimeout(() => navigate('/admin/questions'), 800);
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Failed to save question');
    } finally {
      setSubmitLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-6 max-w-5xl mx-auto text-left">
        <div className="h-4 w-40 bg-slate-200 rounded-md mb-2"></div>
        <div className="space-y-2">
          <div className="h-8 w-64 bg-slate-200 rounded-lg"></div>
          <div className="h-4 w-96 bg-slate-100 rounded-md"></div>
        </div>
        <div className="bg-white border border-slate-100 rounded-2xl p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <div className="h-3 w-16 bg-slate-200 rounded"></div>
              <div className="h-10 bg-slate-100 rounded-lg"></div>
            </div>
            <div className="space-y-2">
              <div className="h-3 w-20 bg-slate-200 rounded"></div>
              <div className="h-10 bg-slate-100 rounded-lg"></div>
            </div>
            <div className="space-y-2">
              <div className="h-3 w-20 bg-slate-200 rounded"></div>
              <div className="h-10 bg-slate-100 rounded-lg"></div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <div className="h-3 w-28 bg-slate-200 rounded"></div>
              <div className="h-24 bg-slate-100 rounded-lg"></div>
            </div>
            <div className="space-y-2">
              <div className="h-3 w-28 bg-slate-200 rounded"></div>
              <div className="h-24 bg-slate-100 rounded-lg"></div>
            </div>
          </div>
          <div className="space-y-4 bg-slate-50/50 p-5 rounded-2xl border border-slate-100">
            <div className="h-3.5 w-32 bg-slate-200 rounded"></div>
            {[1, 2, 3, 4].map(n => (
              <div key={n} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="h-10 bg-slate-100 rounded-lg"></div>
                <div className="h-10 bg-slate-100 rounded-lg"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left max-w-5xl mx-auto">
      <Toaster position="top-right" richColors />
      
      <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 mb-2">
        <Link to="/admin/questions" className="hover:text-primary transition flex items-center">
          <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Back to Questions Bank
        </Link>
      </div>

      <PageHeader
        title={isEditMode ? 'Edit Question Details' : 'Add New Question'}
        subtitle="Specify questions details, select subjects, format optional statements or pairing grids, and set correct options"
      />

      <form onSubmit={handleSubmit(onSubmit)} className="bg-white border border-slate-100 shadow-xs rounded-2xl p-6 space-y-6">
        
        {/* Core details */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <FormField label="Subject *" error={errors.subject?.message} required>
            <select
              {...register('subject')}
              className="block w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
            >
              <option value="">Select Subject</option>
              {masterSubjects.map(s => (
                <option key={s.id} value={s.name}>{s.name}</option>
              ))}
            </select>
          </FormField>

          <FormField label="Difficulty Level *" error={errors.categoryType?.message} required>
            <select
              {...register('categoryType')}
              className="block w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </FormField>

          <FormField label="Question Type *" error={errors.questionType?.message} required>
            <select
              {...register('questionType')}
              className="block w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
            >
              <option value="mcq">Standard MCQ</option>
              <option value="statement">Statement-based</option>
              <option value="pairs">Match-the-Pairs</option>
            </select>
          </FormField>
        </div>

        {/* Question texts English & Gujarati side-by-side */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField label="Question Description (English) *" error={errors.questionText_en?.message} required>
            <textarea
              rows={3}
              {...register('questionText_en')}
              placeholder={questionType === 'statement' ? 'e.g. Consider the following statements:' : questionType === 'pairs' ? 'e.g. Match the following:' : 'Enter question description'}
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
            />
          </FormField>

          <FormField label="Question Description (Gujarati - Optional)" error={errors.questionText_gu?.message}>
            <textarea
              rows={3}
              {...register('questionText_gu')}
              placeholder="પ્રશ્નનું ગુજરાતી વર્ણન લખો"
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
            />
          </FormField>
        </div>

        {/* Statement-based dynamic fields */}
        {questionType === 'statement' && (
          <div className="space-y-4 bg-amber-50/40 p-5 rounded-2xl border border-amber-100/60">
            <div className="flex justify-between items-center mb-2">
              <p className="text-xs font-bold text-amber-800 uppercase tracking-wider">Statements Definition</p>
              <button
                type="button"
                onClick={addStatement}
                className="inline-flex items-center text-xs font-semibold bg-amber-100 text-amber-800 px-3 py-1.5 rounded-lg hover:bg-amber-200 transition"
              >
                <Plus className="h-3.5 w-3.5 mr-1" /> Add Statement
              </button>
            </div>
            
            {statements.map((s, idx) => (
              <div key={idx} className="space-y-2 border-b border-amber-100/50 pb-3 last:border-0 last:pb-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-600">Statement {idx + 1}</span>
                  {statements.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeStatement(idx)}
                      className="text-xs font-semibold text-danger hover:underline flex items-center"
                    >
                      <X className="h-3.5 w-3.5 mr-0.5" /> Remove
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input
                    type="text"
                    placeholder="Statement English text"
                    value={s.text_en}
                    onChange={(e) => updateStatement(idx, 'text_en', e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-hidden focus:border-amber-400"
                  />
                  <input
                    type="text"
                    placeholder="Statement Gujarati text"
                    value={s.text_gu}
                    onChange={(e) => updateStatement(idx, 'text_gu', e.target.value)}
                    className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-hidden focus:border-amber-400"
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Match-the-Pairs dynamic fields */}
        {questionType === 'pairs' && (
          <div className="space-y-6 bg-violet-50/40 p-5 rounded-2xl border border-violet-100/60">
            <p className="text-xs font-bold text-violet-800 uppercase tracking-wider mb-2">Match the Pairs Config</p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Left Column (Numbers) */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <p className="text-xs font-bold text-slate-700">Left Column (Numbered)</p>
                  <button
                    type="button"
                    onClick={addMatchColumnL}
                    className="inline-flex items-center text-[10px] font-semibold bg-violet-100 text-violet-800 px-2 py-1 rounded hover:bg-violet-200 transition"
                  >
                    <Plus className="h-3 w-3 mr-0.5" /> Add Left Item
                  </button>
                </div>
                {matchColumnL.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded bg-violet-100 text-violet-850 flex items-center justify-center text-xs font-bold">{item.key}</span>
                    <input
                      type="text"
                      placeholder="English text"
                      value={item.text_en}
                      onChange={(e) => updateMatchColumnL(idx, 'text_en', e.target.value)}
                      className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-hidden"
                    />
                    <input
                      type="text"
                      placeholder="Gujarati"
                      value={item.text_gu}
                      onChange={(e) => updateMatchColumnL(idx, 'text_gu', e.target.value)}
                      className="w-28 px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-hidden"
                    />
                    {matchColumnL.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeMatchColumnL(idx)}
                        className="p-1 text-slate-400 hover:text-danger"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Right Column (Letters) */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <p className="text-xs font-bold text-slate-700">Right Column (Alphabetical)</p>
                  <button
                    type="button"
                    onClick={addMatchColumnR}
                    className="inline-flex items-center text-[10px] font-semibold bg-violet-100 text-violet-800 px-2 py-1 rounded hover:bg-violet-200 transition"
                  >
                    <Plus className="h-3 w-3 mr-0.5" /> Add Right Item
                  </button>
                </div>
                {matchColumnR.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded bg-violet-100 text-violet-850 flex items-center justify-center text-xs font-bold">{item.key}</span>
                    <input
                      type="text"
                      placeholder="English text"
                      value={item.text_en}
                      onChange={(e) => updateMatchColumnR(idx, 'text_en', e.target.value)}
                      className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-hidden"
                    />
                    <input
                      type="text"
                      placeholder="Gujarati"
                      value={item.text_gu}
                      onChange={(e) => updateMatchColumnR(idx, 'text_gu', e.target.value)}
                      className="w-28 px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-hidden"
                    />
                    {matchColumnR.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeMatchColumnR(idx)}
                        className="p-1 text-slate-400 hover:text-danger"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

            </div>
          </div>
        )}

        {/* Options grid with English & Gujarati translations side-by-side */}
        <div className="space-y-4 bg-slate-50/50 border border-slate-100 p-5 rounded-2xl">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Multiple Choice Options</p>
          
          {/* Option A */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Option A (English) *" error={errors.optionA_en?.message} required>
              <input type="text" {...register('optionA_en')} className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden" />
            </FormField>
            <FormField label="Option A (Gujarati)">
              <input type="text" {...register('optionA_gu')} className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden" />
            </FormField>
          </div>

          {/* Option B */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Option B (English) *" error={errors.optionB_en?.message} required>
              <input type="text" {...register('optionB_en')} className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden" />
            </FormField>
            <FormField label="Option B (Gujarati)">
              <input type="text" {...register('optionB_gu')} className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden" />
            </FormField>
          </div>

          {/* Option C */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Option C (English) *" error={errors.optionC_en?.message} required>
              <input type="text" {...register('optionC_en')} className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden" />
            </FormField>
            <FormField label="Option C (Gujarati)">
              <input type="text" {...register('optionC_gu')} className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden" />
            </FormField>
          </div>

          {/* Option D */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Option D (English) *" error={errors.optionD_en?.message} required>
              <input type="text" {...register('optionD_en')} className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden" />
            </FormField>
            <FormField label="Option D (Gujarati)">
              <input type="text" {...register('optionD_gu')} className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden" />
            </FormField>
          </div>
        </div>

        {/* Correct option */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField label="Correct Option *" error={errors.correctOption?.message} required>
            <select
              {...register('correctOption')}
              className="block w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
            >
              <option value="A">Option A</option>
              <option value="B">Option B</option>
              <option value="C">Option C</option>
              <option value="D">Option D</option>
            </select>
          </FormField>
        </div>

        {/* Form buttons */}
        <div className="flex justify-end space-x-3 border-t border-slate-100 pt-6 mt-6">
          <button
            type="button"
            onClick={() => navigate('/admin/questions')}
            className="px-6 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitLoading}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-primary-mid transition disabled:opacity-40 cursor-pointer"
          >
            {submitLoading ? 'Saving...' : 'Save Question'}
          </button>
        </div>
      </form>
    </div>
  );
}
