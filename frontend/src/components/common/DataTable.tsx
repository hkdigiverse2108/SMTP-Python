import React from 'react';
import { Loader } from './Loader';
import { EmptyState } from './EmptyState';

export interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[] | undefined;
  loading: boolean;
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
  page?: number;
  limit?: number;
}

export function DataTable<T>({
  columns,
  data,
  loading,
  onRowClick,
  emptyMessage = 'No records found.',
  page = 1,
  limit = 10
}: DataTableProps<T>) {
  if (loading) {
    return <Loader />;
  }

  if (!data || data.length === 0) {
    return <EmptyState message={emptyMessage} />;
  }

  return (
    <div className="overflow-x-auto border border-slate-100 rounded-xl bg-white shadow-xs">
      <table className="min-w-full divide-y divide-slate-100 text-left">
        <thead className="bg-slate-50/75">
          <tr>
            <th
              scope="col"
              className="px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500 w-16"
            >
              Sr.No.
            </th>
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className="px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {data.map((row, idx) => {
            const keyVal = (row as any).id || (row as any)._id || idx.toString();
            const srNo = (page - 1) * limit + idx + 1;
            return (
              <tr
                key={keyVal}
                onClick={() => onRowClick && onRowClick(row)}
                className={`transition-colors ${
                  onRowClick ? 'cursor-pointer hover:bg-slate-50/50' : ''
                }`}
              >
                <td className="whitespace-nowrap px-6 py-4 text-sm font-semibold text-slate-400">
                  {srNo}
                </td>
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className="whitespace-nowrap px-6 py-4 text-sm text-slate-700"
                  >
                    {col.render ? col.render(row) : (row as any)[col.key]}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
