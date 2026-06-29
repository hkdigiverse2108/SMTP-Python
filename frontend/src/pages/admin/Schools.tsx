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
  name: z.string().min(2, { message: 'School name is required' }),
  address: z.string().min(5, { message: 'Address is required' }),
  principalName: z.string().optional(),
  contactPrimary: z.string().min(10, { message: 'Primary contact must be 10 digits' }),
  contactSecondary: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

interface SchoolItem {
  id: string;
  name: string;
  address: string;
  principalName?: string;
  contactPrimary: string;
  contactSecondary?: string;
}

export function Schools() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSchool, setEditingSchool] = useState<SchoolItem | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);

  const { data, page, setPage, totalPages, hasNext, hasPrev, search, setSearch, refetch, isLoading } = 
    usePagination('/schools', 10);

  const { register, handleSubmit, formState: { errors }, reset, setValue } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const handleOpenCreate = () => {
    setEditingSchool(null);
    reset({
      name: '',
      address: '',
      principalName: '',
      contactPrimary: '',
      contactSecondary: '',
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (school: SchoolItem) => {
    setEditingSchool(school);
    setValue('name', school.name);
    setValue('address', school.address);
    setValue('principalName', school.principalName || '');
    setValue('contactPrimary', school.contactPrimary);
    setValue('contactSecondary', school.contactSecondary || '');
    setModalOpen(true);
  };

  const onSubmit = async (formData: FormData) => {
    setSubmitLoading(true);
    try {
      if (editingSchool) {
        await update('/schools', editingSchool.id, formData);
        toast.success('School updated successfully');
      } else {
        await create('/schools', formData);
        toast.success('School created successfully');
      }
      refetch();
      setModalOpen(false);
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Failed to save school details');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await remove('/schools', deleteId);
      toast.success('School deleted successfully');
      refetch();
    } catch (e: any) {
      toast.error('Failed to delete school');
    }
  };

  const columns: Column<SchoolItem>[] = [
    { key: 'name', header: 'School Name' },
    { key: 'principalName', header: 'Principal' },
    { key: 'contactPrimary', header: 'Contact Primary' },
    { key: 'address', header: 'Address' },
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
        title="Manage Schools"
        subtitle="View, create, edit, or remove school registrations from the platform"
        actions={
          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-primary-mid transition"
          >
            <Plus className="h-4 w-4 mr-1.5" /> Add School
          </button>
        }
      />

      <div className="flex justify-between items-center mb-4">
        <SearchInput placeholder="Search schools..." onChange={setSearch} />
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
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingSchool ? 'Edit School Details' : 'Register New School'}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormField label="School Name" error={errors.name?.message} required>
            <input
              type="text"
              {...register('name')}
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
            />
          </FormField>

          <FormField label="Address" error={errors.address?.message} required>
            <input
              type="text"
              {...register('address')}
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
            />
          </FormField>

          <FormField label="Principal Name" error={errors.principalName?.message}>
            <input
              type="text"
              {...register('principalName')}
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
            />
          </FormField>

          <FormField label="Primary Contact Number" error={errors.contactPrimary?.message} required>
            <input
              type="text"
              {...register('contactPrimary')}
              placeholder="10-digit mobile"
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
            />
          </FormField>

          <FormField label="Secondary Contact Number" error={errors.contactSecondary?.message}>
            <input
              type="text"
              {...register('contactSecondary')}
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
              {submitLoading ? 'Saving...' : 'Save School'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        message="Are you sure you want to delete this school? This will also affect associated student logins and school admin accounts."
        onConfirm={handleDelete}
      />
    </div>
  );
}
