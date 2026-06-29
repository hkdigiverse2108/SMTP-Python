import React, { useState } from 'react';
import { usePagination } from '@/hooks/usePagination';
import { create, update, remove } from '@/api/common';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, Column } from '@/components/common/DataTable';
import { Pagination } from '@/components/common/Pagination';
import { SearchInput } from '@/components/common/SearchInput';
import { Modal } from '@/components/common/Modal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FormField } from '@/components/common/FormField';
import { Plus, Edit2, Trash2, Video as VideoIcon } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast, Toaster } from 'sonner';

const schema = z.object({
  title: z.string().min(2, { message: 'Video title is required' }),
  youtubeUrl: z.string().url({ message: 'Must be a valid YouTube URL' }),
  description: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

interface VideoItem {
  id: string;
  title: string;
  youtubeUrl: string;
  description?: string;
  checkpoints: {
    timeInSeconds: number;
    questions: {
      questionText: string;
      options: string[];
      correctOption: string;
    }[];
  }[];
}

export function Videos() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVideo, setEditingVideo] = useState<VideoItem | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  
  // Custom checkpoints state for create/edit
  const [checkpoints, setCheckpoints] = useState<any[]>([]);

  const { data, page, setPage, totalPages, hasNext, hasPrev, search, setSearch, refetch, isLoading } = 
    usePagination('/videos', 10);

  const { register, handleSubmit, formState: { errors }, reset, setValue } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const handleOpenCreate = () => {
    setEditingVideo(null);
    setCheckpoints([]);
    reset({
      title: '',
      youtubeUrl: '',
      description: '',
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (vid: VideoItem) => {
    setEditingVideo(vid);
    setCheckpoints(vid.checkpoints || []);
    setValue('title', vid.title);
    setValue('youtubeUrl', vid.youtubeUrl);
    setValue('description', vid.description || '');
    setModalOpen(true);
  };

  const onSubmit = async (formData: FormData) => {
    setSubmitLoading(true);
    const body = {
      ...formData,
      checkpoints
    };

    try {
      if (editingVideo) {
        await update('/videos', editingVideo.id, body);
        toast.success('Video updated successfully');
      } else {
        await create('/videos', body);
        toast.success('Video uploaded successfully');
      }
      refetch();
      setModalOpen(false);
    } catch (e: any) {
      toast.error('Failed to save video details');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await remove('/videos', deleteId);
      toast.success('Video removed successfully');
      refetch();
    } catch (e: any) {
      toast.error('Failed to remove video');
    }
  };

  const addCheckpoint = () => {
    setCheckpoints(prev => [
      ...prev,
      {
        timeInSeconds: 60,
        questions: [
          {
            questionText: 'Is this concept clear?',
            options: ['YES', 'NO'],
            correctOption: 'YES'
          }
        ]
      }
    ]);
  };

  const removeCheckpoint = (idx: number) => {
    setCheckpoints(prev => prev.filter((_, i) => i !== idx));
  };

  const handleCpTimeChange = (idx: number, seconds: number) => {
    setCheckpoints(prev => {
      const copy = [...prev];
      copy[idx].timeInSeconds = seconds;
      return copy;
    });
  };

  const columns: Column<VideoItem>[] = [
    { key: 'title', header: 'Video Title' },
    { key: 'youtubeUrl', header: 'YouTube link' },
    {
      key: 'checkpoints',
      header: 'Checkpoint Quizzes',
      render: (row) => `${row.checkpoints?.length || 0} Checkpoints`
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
        title="Manage Video Lectures"
        subtitle="Upload training videos, configure quiz checkpoints to test student comprehension, and track watch statistics"
        actions={
          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-primary-mid transition"
          >
            <Plus className="h-4 w-4 mr-1.5" /> Add Video
          </button>
        }
      />

      <div className="flex justify-between items-center mb-4">
        <SearchInput placeholder="Search lectures..." onChange={setSearch} />
      </div>

      <DataTable columns={columns} data={data?.data} loading={isLoading} page={page} />
      <Pagination
        page={page}
        totalPages={data?.totalPages || 1}
        hasNext={data?.hasNext || false}
        hasPrev={data?.hasPrev || false}
        onPageChange={setPage}
      />

      {/* Video Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingVideo ? 'Edit Lecture' : 'Upload Video Lecture'}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormField label="Video Title" error={errors.title?.message} required>
            <input type="text" {...register('title')} className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
          </FormField>

          <FormField label="YouTube Embed / Watch Link" error={errors.youtubeUrl?.message} required>
            <input type="text" {...register('youtubeUrl')} placeholder="https://www.youtube.com/watch?v=..." className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
          </FormField>

          <FormField label="Description" error={errors.description?.message}>
            <textarea rows={2} {...register('description')} className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
          </FormField>

          {/* Checkpoint list */}
          <div className="border border-slate-100 p-4 rounded-xl bg-slate-50/50 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Video Checkpoints</span>
              <button
                type="button"
                onClick={addCheckpoint}
                className="text-xs font-semibold text-primary hover:text-primary-mid flex items-center"
              >
                <Plus className="h-3 w-3 mr-1" /> Add Checkpoint
              </button>
            </div>

            {checkpoints.map((cp, idx) => (
              <div key={idx} className="bg-white border border-slate-100 p-3 rounded-lg flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-semibold text-slate-500">Trigger at:</span>
                  <input
                    type="number"
                    value={cp.timeInSeconds}
                    onChange={(e) => handleCpTimeChange(idx, Number(e.target.value))}
                    className="w-16 px-1.5 py-0.5 border border-slate-200 rounded text-xs"
                  />
                  <span className="text-[10px] text-slate-400">sec</span>
                </div>
                <button
                  type="button"
                  onClick={() => removeCheckpoint(idx)}
                  className="text-xs text-danger font-semibold hover:underline"
                >
                  Remove
                </button>
              </div>
            ))}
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
              disabled={submitLoading}
              className="px-4 py-2 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-primary-mid transition"
            >
              Save Video
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        message="Are you sure you want to remove this video lecture?"
        onConfirm={handleDelete}
      />
    </div>
  );
}
