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
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast, Toaster } from 'sonner';

const schema = z.object({
  name: z.string().min(2, { message: 'Subject name must be at least 2 characters' }),
});

type FormData = z.infer<typeof schema>;

interface SubjectItem {
  id: string;
  name: string;
}

export function Subjects() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<SubjectItem | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);

  const { data, page, setPage, setSearch, refetch, isLoading } = 
    usePagination('/subjects', 10);

  const { register, handleSubmit, formState: { errors }, reset, setValue } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const handleOpenCreate = () => {
    setEditingSubject(null);
    reset({
      name: '',
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (subject: SubjectItem) => {
    setEditingSubject(subject);
    setValue('name', subject.name);
    setModalOpen(true);
  };

  const onSubmit = async (formData: FormData) => {
    setSubmitLoading(true);
    try {
      if (editingSubject) {
        await update('/subjects', editingSubject.id, formData);
        toast.success('Subject updated successfully');
      } else {
        await create('/subjects', formData);
        toast.success('Subject created successfully');
      }
      refetch();
      setModalOpen(false);
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Failed to save subject details');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await remove('/subjects', deleteId);
      toast.success('Subject deleted successfully');
      refetch();
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Failed to delete subject');
    } finally {
      setDeleteId(null);
    }
  };

  const columns: Column<SubjectItem>[] = [
    { key: 'name', header: 'Subject Name' },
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
    <div className="space-y-6 text-left">
      <Toaster position="top-right" richColors />
      <PageHeader
        title="Manage Subjects"
        subtitle="Manage master dynamic subject records that can be allocated in exams and assigned to questions"
        actions={
          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-primary-mid transition"
          >
            <Plus className="h-4 w-4 mr-1.5" /> Add Subject
          </button>
        }
      />

      <div className="flex justify-between items-center mb-4">
        <SearchInput placeholder="Search subjects..." onChange={setSearch} />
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
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingSubject ? 'Edit Subject Details' : 'Add Master Subject'}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormField label="Subject Name" error={errors.name?.message} required>
            <input
              type="text"
              {...register('name')}
              placeholder="e.g. Mathematics"
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
            />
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
              {submitLoading ? 'Saving...' : 'Save Subject'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        message="Are you sure you want to delete this subject?"
        onConfirm={handleDelete}
      />
    </div>
  );
}
