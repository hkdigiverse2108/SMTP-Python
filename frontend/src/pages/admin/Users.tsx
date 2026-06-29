import React, { useState, useEffect } from 'react';
import { usePagination } from '@/hooks/usePagination';
import { create, update, remove, getList } from '@/api/common';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, Column } from '@/components/common/DataTable';
import { Pagination } from '@/components/common/Pagination';
import { SearchInput } from '@/components/common/SearchInput';
import { Modal } from '@/components/common/Modal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FormField } from '@/components/common/FormField';
import { Plus, Edit2, Trash2, Eye, EyeOff } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast, Toaster } from 'sonner';
import { SearchableSelect } from '@/components/common/SearchableSelect';

const schema = z.object({
  name: z.string().min(2, { message: 'Full name is required' }),
  mobile: z.string().min(10, { message: 'Mobile must be at least 10 digits' }),
  email: z.string().email({ message: 'Invalid email address' }).optional().or(z.literal('')),
  schoolId: z.string().min(1, { message: 'School selection is required' }),
  password: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

interface UserItem {
  id: string;
  name: string;
  mobile: string;
  email?: string;
  schoolId: string;
  schoolName?: string;
  passwordText?: string;
}

interface SchoolOption {
  id: string;
  name: string;
}

export function Users() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [schools, setSchools] = useState<SchoolOption[]>([]);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { data, page, setPage, totalPages, hasNext, hasPrev, search, setSearch, refetch, isLoading } = 
    usePagination('/users', 10);

  const { register, handleSubmit, formState: { errors }, reset, setValue, watch } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    register('schoolId');
  }, [register]);

  const selectedSchoolId = watch('schoolId');

  // Fetch school options for dropdown
  useEffect(() => {
    getList('/schools', { all: true })
      .then((res) => setSchools(res.data.data))
      .catch((err) => console.error(err));
  }, []);

  const handleOpenCreate = () => {
    setEditingUser(null);
    setShowPassword(false);
    reset({
      name: '',
      mobile: '',
      email: '',
      schoolId: '',
      password: '',
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (user: UserItem) => {
    setEditingUser(user);
    setShowPassword(false);
    setValue('name', user.name);
    setValue('mobile', user.mobile);
    setValue('email', user.email || '');
    setValue('schoolId', user.schoolId);
    setValue('password', '');
    setModalOpen(true);
  };

  const onSubmit = async (formData: FormData) => {
    setSubmitLoading(true);
    // Cleanup empty email
    const body = { ...formData };
    if (!body.email) delete body.email;
    if (!body.password) delete body.password;

    try {
      if (editingUser) {
        await update('/users', editingUser.id, body);
        toast.success('School Admin updated successfully');
      } else {
        const res = await create('/users', body);
        const autoPass = res.data.data.password;
        toast.success(`School Admin created successfully! Temp password: ${autoPass}`, {
          duration: 10000,
        });
      }
      refetch();
      setModalOpen(false);
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Failed to save admin account');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await remove('/users', deleteId);
      toast.success('Admin account deleted');
      refetch();
    } catch (e: any) {
      toast.error('Failed to delete account');
    }
  };

  // Map school names for display
  const schoolsMap = React.useMemo(() => {
    return new Map(schools.map(s => [s.id, s.name]));
  }, [schools]);

  const columns: Column<UserItem>[] = [
    { key: 'name', header: 'Name' },
    { key: 'mobile', header: 'Mobile (Username)' },
    { key: 'passwordText', header: 'Password', render: (row) => <span className="font-mono bg-slate-50 px-2 py-1 rounded text-xs border border-slate-100 font-semibold text-slate-800">{row.passwordText || '********'}</span> },
    { key: 'email', header: 'Email' },
    {
      key: 'schoolId',
      header: 'Associated School',
      render: (row) => schoolsMap.get(row.schoolId) || row.schoolName || 'Unknown School'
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
        title="School Administrators"
        subtitle="Manage login accounts for school administrators to view their students and results"
        actions={
          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-primary-mid transition"
          >
            <Plus className="h-4 w-4 mr-1.5" /> Add Admin
          </button>
        }
      />

      <div className="flex justify-between items-center mb-4">
        <SearchInput placeholder="Search admins..." onChange={setSearch} />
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
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingUser ? 'Edit Admin Details' : 'Create School Admin Account'}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormField label="Full Name" error={errors.name?.message} required>
            <input
              type="text"
              {...register('name')}
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
            />
          </FormField>

          <FormField label="Mobile Number" error={errors.mobile?.message} required>
            <input
              type="text"
              {...register('mobile')}
              placeholder="Used as username for login"
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
            />
          </FormField>

          <FormField label="Email Address" error={errors.email?.message}>
            <input
              type="email"
              {...register('email')}
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
            />
          </FormField>

          <SearchableSelect
            label="Assign School *"
            options={schools}
            value={selectedSchoolId || ''}
            onChange={(val) => setValue('schoolId', val, { shouldValidate: true })}
            placeholder="Search and select school..."
            error={errors.schoolId?.message}
          />

          {!editingUser && (
            <FormField label="Password (Optional)" error={errors.password?.message}>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  {...register('password')}
                  placeholder="Leave blank to auto-generate"
                  className="block w-full pl-3 pr-10 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </FormField>
          )}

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
              {submitLoading ? 'Saving...' : 'Save User'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        message="Are you sure you want to delete this admin account?"
        onConfirm={handleDelete}
      />
    </div>
  );
}
