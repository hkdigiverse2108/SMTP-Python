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
import { Plus, Edit2, Trash2, Download } from 'lucide-react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast, Toaster } from 'sonner';
import { SearchableSelect } from '@/components/common/SearchableSelect';
import { DatePicker } from '@/components/common/DatePicker';

const schema = z.object({
  firstName: z.string().min(1, { message: 'First name is required' }),
  middleName: z.string().min(1, { message: 'Middle name is required' }),
  lastName: z.string().min(1, { message: 'Last name is required' }),
  mobile: z.string().min(10, { message: 'Mobile must be at least 10 digits' }),
  email: z.string().email({ message: 'Invalid email' }).optional().or(z.literal('')),
  dob: z.string().min(1, { message: 'Date of birth is required' }),
  schoolId: z.string().min(1, { message: 'School selection is required' }),
  standard: z.string().min(1, { message: 'Standard is required' }),
  division: z.string().min(1, { message: 'Division is required' }),
  rollNo: z.string().min(1, { message: 'Roll number is required' }),
});

const convertYMDtoDMY = (val: string) => {
  if (!val) return '';
  const parts = val.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`; // YYYY-MM-DD to DD/MM/YYYY
  }
  return val;
};

const convertDMYtoYMD = (val: string) => {
  if (!val) return '';
  const parts = val.split('/');
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`; // DD/MM/YYYY to YYYY-MM-DD
  }
  return val;
};

type FormData = z.infer<typeof schema>;

interface StudentItem {
  id: string;
  name: string;
  mobile: string;
  email?: string;
  dob: string;
  otr: string;
  schoolId: string;
  standard: string;
  division: string;
  rollNo: string;
}

interface SchoolOption {
  id: string;
  name: string;
}

export function Students() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentItem | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [schools, setSchools] = useState<SchoolOption[]>([]);
  const [submitLoading, setSubmitLoading] = useState(false);

  // Filters state
  const [filterSchool, setFilterSchool] = useState('');
  const [filterStandard, setFilterStandard] = useState('');
  const [filterDivision, setFilterDivision] = useState('');

  const { data, page, setPage, totalPages, hasNext, hasPrev, search, setSearch, refetch, isLoading } = 
    usePagination('/students', 10, {
      schoolId: filterSchool,
      standard: filterStandard,
      division: filterDivision
    });

  const { register, handleSubmit, formState: { errors }, reset, setValue, watch, control } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    register('schoolId');
  }, [register]);

  const selectedSchoolId = watch('schoolId');

  useEffect(() => {
    getList('/schools', { all: true })
      .then((res) => setSchools(res.data.data))
      .catch((err) => console.error(err));
  }, []);

  const handleOpenCreate = () => {
    setEditingStudent(null);
    reset({
      firstName: '',
      middleName: '',
      lastName: '',
      mobile: '',
      email: '',
      dob: '',
      schoolId: '',
      standard: '',
      division: '',
      rollNo: '',
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (student: StudentItem) => {
    setEditingStudent(student);
    const parts = student.name.trim().split(/\s+/);
    let firstName = '';
    let middleName = '';
    let lastName = '';
    if (parts.length >= 3) {
      firstName = parts[0];
      middleName = parts[1];
      lastName = parts.slice(2).join(' ');
    } else if (parts.length === 2) {
      firstName = parts[0];
      middleName = '';
      lastName = parts[1];
    } else if (parts.length === 1) {
      firstName = parts[0];
      middleName = '';
      lastName = '';
    }
    setValue('firstName', firstName);
    setValue('middleName', middleName);
    setValue('lastName', lastName);
    setValue('mobile', student.mobile);
    setValue('email', student.email || '');
    setValue('dob', convertDMYtoYMD(student.dob));
    setValue('schoolId', student.schoolId);
    setValue('standard', student.standard);
    setValue('division', student.division);
    setValue('rollNo', student.rollNo);
    setModalOpen(true);
  };

  const onSubmit = async (formData: FormData) => {
    setSubmitLoading(true);
    const fullName = [formData.firstName.trim(), formData.middleName.trim(), formData.lastName.trim()].filter(Boolean).join(' ');
    const body = {
      ...formData,
      name: fullName,
      dob: convertYMDtoDMY(formData.dob)
    };
    if (!body.email) delete body.email;
    delete (body as any).firstName;
    delete (body as any).middleName;
    delete (body as any).lastName;

    try {
      if (editingStudent) {
        await update('/students', editingStudent.id, body);
        toast.success('Student updated successfully');
      } else {
        const res = await create('/students', body);
        const { otr, dob } = res.data.data;
        toast.success(`Student Registered! OTR: ${otr} | DOB: ${dob}`, {
          duration: 10000,
        });
      }
      refetch();
      setModalOpen(false);
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Failed to register student');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await remove('/students', deleteId);
      toast.success('Student account deleted');
      refetch();
    } catch (e: any) {
      toast.error('Failed to delete student');
    }
  };

  const handleExportCSV = () => {
    let url = `${import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/v1'}/students/export?`;
    if (filterSchool) url += `schoolId=${filterSchool}&`;
    if (filterStandard) url += `standard=${filterStandard}&`;
    
    // Trigger download
    const token = localStorage.getItem('token');
    fetch(url, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
    .then(res => res.blob())
    .then(blob => {
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = 'students.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
    })
    .catch(err => toast.error('Failed to export students list'));
  };

  const schoolsMap = React.useMemo(() => {
    return new Map(schools.map(s => [s.id, s.name]));
  }, [schools]);

  const columns: Column<StudentItem>[] = [
    { key: 'otr', header: 'OTR' },
    { key: 'name', header: 'Student Name' },
    { key: 'mobile', header: 'Mobile' },
    { key: 'dob', header: 'DOB' },
    {
      key: 'schoolId',
      header: 'School',
      render: (row) => schoolsMap.get(row.schoolId) || 'Unknown'
    },
    { key: 'standard', header: 'Std' },
    { key: 'division', header: 'Div' },
    { key: 'rollNo', header: 'Roll No' },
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
        title="Student Directory"
        subtitle="Manage student registers, perform imports/exports, and track registration OTR numbers"
        actions={
          <>
            <button
              onClick={handleExportCSV}
              className="inline-flex items-center rounded-lg bg-white border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <Download className="h-4 w-4 mr-1.5" /> Export CSV
            </button>
            <button
              onClick={handleOpenCreate}
              className="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-primary-mid transition"
            >
              <Plus className="h-4 w-4 mr-1.5" /> Register Student
            </button>
          </>
        }
      />

      {/* Filters row */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-4">
        <SearchableSelect
          options={schools}
          value={filterSchool}
          onChange={setFilterSchool}
          placeholder="All Schools"
        />

        <input
          type="text"
          placeholder="Filter Standard (e.g. 10)"
          value={filterStandard}
          onChange={(e) => setFilterStandard(e.target.value)}
          className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-hidden"
        />

        <input
          type="text"
          placeholder="Filter Division (e.g. A)"
          value={filterDivision}
          onChange={(e) => setFilterDivision(e.target.value)}
          className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-hidden"
        />

        <SearchInput placeholder="Search students..." onChange={setSearch} />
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
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingStudent ? 'Edit Student Profile' : 'Register Student Profile'}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <FormField label="First Name" error={errors.firstName?.message} required>
              <input
                type="text"
                {...register('firstName')}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
              />
            </FormField>
            <FormField label="Middle Name" error={errors.middleName?.message} required>
              <input
                type="text"
                {...register('middleName')}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
              />
            </FormField>
            <FormField label="Last Name" error={errors.lastName?.message} required>
              <input
                type="text"
                {...register('lastName')}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Mobile Number" error={errors.mobile?.message} required>
              <input
                type="text"
                {...register('mobile')}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid"
              />
            </FormField>
            
            <FormField label="Date of Birth" error={errors.dob?.message} required>
              <Controller
                control={control}
                name="dob"
                render={({ field }) => (
                  <DatePicker
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="DD-MM-YYYY"
                  />
                )}
              />
            </FormField>
          </div>

          <FormField label="Email Address" error={errors.email?.message}>
            <input
              type="email"
              {...register('email')}
              className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid"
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

          <div className="grid grid-cols-3 gap-4">
            <FormField label="Standard" error={errors.standard?.message} required>
              <select
                {...register('standard')}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
              >
                <option value="">Select Standard</option>
                {Array.from({ length: 12 }, (_, i) => String(i + 1)).map(std => (
                  <option key={std} value={std}>{std}</option>
                ))}
              </select>
            </FormField>

            <FormField label="Division" error={errors.division?.message} required>
              <select
                {...register('division')}
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
              >
                <option value="">Select Division</option>
                {Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i)).map(div => (
                  <option key={div} value={div}>{div}</option>
                ))}
              </select>
            </FormField>

            <FormField label="Roll No" error={errors.rollNo?.message} required>
              <input
                type="text"
                {...register('rollNo')}
                placeholder="e.g. 15"
                className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-primary-mid focus:ring-1 focus:ring-primary-mid"
              />
            </FormField>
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
              className="px-4 py-2 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-primary-mid transition disabled:opacity-40"
            >
              {submitLoading ? 'Registering...' : 'Register'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        message="Are you sure you want to delete this student profile? They will no longer be able to log in using their OTR."
        onConfirm={handleDelete}
      />
    </div>
  );
}
