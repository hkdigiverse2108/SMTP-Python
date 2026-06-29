import React, { useState, useEffect } from 'react';
import { usePagination } from '@/hooks/usePagination';
import { update, getList } from '@/api/common';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, Column } from '@/components/common/DataTable';
import { Pagination } from '@/components/common/Pagination';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Check, X, ShieldAlert } from 'lucide-react';
import { toast, Toaster } from 'sonner';
import { SearchableSelect } from '@/components/common/SearchableSelect';

interface PaymentItem {
  id: string;
  studentId: string;
  studentName: string;
  studentMobile: string;
  examId: string;
  examTitle: string;
  schoolName: string;
  amount: number;
  method: string;
  status: string;
  gatewayRef?: string;
}

interface FilterOption {
  id: string;
  name: string;
}

export function Payments() {
  const [schools, setSchools] = useState<FilterOption[]>([]);
  const [exams, setExams] = useState<FilterOption[]>([]);
  
  // Selected payments for bulk actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  
  // Filters
  const [filterSchool, setFilterSchool] = useState('');
  const [filterExam, setFilterExam] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const { data, page, setPage, totalPages, hasNext, hasPrev, refetch, isLoading } = 
    usePagination('/payments', 10, {
      schoolId: filterSchool,
      examId: filterExam,
      status: filterStatus
    });

  useEffect(() => {
    getList('/schools', { all: true }).then(res => setSchools(res.data.data));
    getList('/exams', { all: true }).then(res => setExams(res.data.data));
  }, []);

  const handleApprove = async (id: string) => {
    try {
      await update(`/payments/${id}/approve`, '', {});
      toast.success('Payment approved successfully');
      refetch();
    } catch (e: any) {
      toast.error('Failed to approve payment');
    }
  };

  const handleReject = async (id: string) => {
    try {
      await update(`/payments/${id}/reject`, '', {});
      toast.success('Payment marked as rejected');
      refetch();
    } catch (e: any) {
      toast.error('Failed to reject payment');
    }
  };

  const handleBulkApprove = async () => {
    if (selectedIds.length === 0) return;
    try {
      await update('/payments/bulk-approve', '', { paymentIds: selectedIds });
      toast.success(`Successfully approved ${selectedIds.length} payments`);
      setSelectedIds([]);
      refetch();
    } catch (e: any) {
      toast.error('Failed to perform bulk approval');
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    const records = data?.data || [];
    if (selectedIds.length === records.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(records.map((r: any) => r.id));
    }
  };

  const columns: Column<PaymentItem>[] = [
    {
      key: 'checkbox',
      header: '',
      render: (row) => (
        row.status === 'pending' ? (
          <input
            type="checkbox"
            checked={selectedIds.includes(row.id)}
            onChange={() => toggleSelect(row.id)}
            className="rounded border-slate-300 text-primary focus:ring-primary h-4 w-4"
          />
        ) : null
      )
    },
    { key: 'studentName', header: 'Student Name' },
    { key: 'schoolName', header: 'School Name' },
    { key: 'examTitle', header: 'Exam Paper' },
    {
      key: 'amount',
      header: 'Amount',
      render: (row) => `₹${row.amount}`
    },
    { key: 'method', header: 'Method' },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        row.status === 'pending' ? (
          <div className="flex space-x-2">
            <button
              onClick={() => handleApprove(row.id)}
              title="Approve Cash"
              className="p-1 rounded-md text-emerald-600 bg-emerald-50 hover:bg-emerald-100 transition"
            >
              <Check className="h-4 w-4" />
            </button>
            <button
              onClick={() => handleReject(row.id)}
              title="Reject"
              className="p-1 rounded-md text-danger bg-danger-bg hover:bg-red-100 transition"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <span className="text-xs text-slate-400 font-semibold">{row.gatewayRef || 'Verified'}</span>
        )
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Toaster position="top-right" richColors />
      <PageHeader
        title="Verify Fees & Payments"
        subtitle="Manage student fee structures, approve cash receipts from schools, and track online gateway transaction codes"
      />

      {/* Filters row */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-4">
        <SearchableSelect
          options={schools}
          value={filterSchool}
          onChange={setFilterSchool}
          placeholder="All Schools"
        />

        <SearchableSelect
          options={exams}
          value={filterExam}
          onChange={setFilterExam}
          placeholder="All Exams"
        />

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="block w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-hidden"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending Cash Approval</option>
          <option value="approved">Approved / Paid</option>
          <option value="rejected">Rejected</option>
        </select>

        {selectedIds.length > 0 && (
          <button
            onClick={handleBulkApprove}
            className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 transition"
          >
            <Check className="h-4 w-4 mr-1.5" /> Approve Selected ({selectedIds.length})
          </button>
        )}
      </div>

      <DataTable columns={columns} data={data?.data} loading={isLoading} page={page} />
      <Pagination
        page={page}
        totalPages={data?.totalPages || 1}
        hasNext={data?.hasNext || false}
        hasPrev={data?.hasPrev || false}
        onPageChange={setPage}
      />
    </div>
  );
}
