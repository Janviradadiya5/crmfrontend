/**
 * DataTable Component
 * 
 * WARNING: The `pagination` prop implements CLIENT-SIDE pagination by slicing the data array.
 * This should ONLY be used for small, fully-loaded datasets (e.g., < 100 items).
 * 
 * DO NOT use this pagination for:
 * - Leads, Deals, Tickets, Invoices, Quotations, Contacts, Customers, Companies, Products, Tasks
 * - Any data that should use server-side pagination via API params (skip/limit)
 * 
 * For server-side paginated data, implement pagination in the parent component using:
 * - page state (useState)
 * - API params: { skip: (page - 1) * pageSize, limit: pageSize }
 * - meta.total from ApiListResponse for total count
 * 
 * See: LeadsPage.tsx, TicketsPage.tsx, InvoicesPage.tsx for correct server-side pagination patterns.
 */
import type { ReactNode } from 'react';
import { useState } from 'react';

export interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => ReactNode;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  onRowClick?: (row: T) => void;
  selectable?: boolean;
  bulkActions?: ReactNode;
  pagination?: boolean;
  pageSize?: number;
}

export function DataTable<T>({ columns, data, onRowClick, selectable = false, bulkActions, pagination = false, pageSize = 10 }: DataTableProps<T>) {
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.ceil(data.length / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedData = pagination ? data.slice(startIndex, startIndex + pageSize) : data;

  const handleSelectRow = (index: number) => {
    const newSelected = new Set(selectedRows);
    if (newSelected.has(index)) {
      newSelected.delete(index);
    } else {
      newSelected.add(index);
    }
    setSelectedRows(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedRows.size === paginatedData.length) {
      setSelectedRows(new Set());
    } else {
      setSelectedRows(new Set(paginatedData.map((_, i) => i)));
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-card border border-surface-variant overflow-hidden">
      {selectedRows.size > 0 && bulkActions && (
        <div className="bg-surface-container-low px-4 py-3 border-b border-surface-variant flex items-center justify-between">
          <span className="text-sm text-gray-600">{selectedRows.size} selected</span>
          <div className="flex gap-2">{bulkActions}</div>
        </div>
      )}
      <table className="w-full">
        <thead>
          <tr className="bg-surface-container-low">
            {selectable && (
              <th className="px-4 py-3 w-10">
                <input
                  type="checkbox"
                  checked={selectedRows.size === paginatedData.length && paginatedData.length > 0}
                  onChange={handleSelectAll}
                  className="rounded border-gray-300 text-secondary focus:ring-secondary"
                />
              </th>
            )}
            {columns.map((column) => (
              <th
                key={column.key}
                className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600"
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {paginatedData.map((row, index) => (
            <tr
              key={index}
              onClick={() => onRowClick?.(row)}
              className={`border-b border-surface-variant hover:bg-surface-container-low cursor-pointer transition-colors ${selectedRows.has(index) ? 'bg-surface-container-low' : ''}`}
            >
              {selectable && (
                <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    checked={selectedRows.has(index)}
                    onChange={() => handleSelectRow(index)}
                    className="rounded border-gray-300 text-secondary focus:ring-secondary"
                  />
                </td>
              )}
              {columns.map((column) => (
                <td key={column.key} className="px-4 py-3 text-sm text-gray-700">
                  {column.render ? column.render(row) : (row as any)[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {data.length === 0 && (
        <div className="px-4 py-8 text-center text-sm text-gray-500">
          No data available
        </div>
      )}
      {pagination && totalPages > 1 && (
        <div className="px-4 py-3 border-t border-surface-variant flex items-center justify-between">
          <span className="text-sm text-gray-600">
            Showing {startIndex + 1} to {Math.min(startIndex + pageSize, data.length)} of {data.length}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-surface-container-low disabled:opacity-50"
            >
              Previous
            </button>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-surface-container-low disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
