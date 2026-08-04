import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search, AlertTriangle, Loader2, AlertCircle, Trash2 } from 'lucide-react';
import { useTasks } from '@/hooks/useTasks';
import { usePermission } from '@/hooks/usePermission';
import { TaskFormDrawer } from '@/components/modules/TaskFormDrawer';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useUsers } from '@/hooks/useUsers';
import type { TaskResponse } from '@/types/task';
import { tasksApi } from '@/api/tasks';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';

export function TasksPage() {
  const canRead = usePermission('tasks:read');
  const canWrite = usePermission('tasks:write');
  const canDelete = usePermission('tasks:delete');
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<'All Tasks' | 'My Tasks' | 'Overdue'>('All Tasks');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [search, setSearch] = useState('');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit'>('create');
  const [drawerInitialData, setDrawerInitialData] = useState<TaskResponse | undefined>(undefined);
  const [lockRelation, setLockRelation] = useState<{ related_to_type: string; related_to_id: string } | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<TaskResponse | undefined>(undefined);
  const pageSize = 50;

  const { data: authData } = useQuery({ queryKey: ['currentUser'], queryFn: () => import('@/api/users').then(m => m.usersApi.me()) });
  const { data: usersData } = useUsers({ skip: 0, limit: 200 });
  const qc = useQueryClient();
  const updateTaskById = useMutation({
    mutationFn: ({ id, data, version }: { id: string; data: Partial<TaskResponse>; version: number }) =>
      tasksApi.update(id, data as any, version),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] });
      toast.success('Task updated successfully');
    },
    onError: (error: any) => {
      if (error.response?.status === 409) {
        toast.error('Conflict: This record was changed by someone else. Please refresh.');
      } else {
        toast.error(error.response?.data?.message || 'Failed to update task');
      }
    },
  });

  const deleteTask = useMutation({
    mutationFn: (id: string) => tasksApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] });
      toast.success('Task deleted successfully');
      setDeleteConfirmOpen(false);
      setTaskToDelete(undefined);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete task');
    },
  });

  // Check for pre-filled task data from URL params
  useEffect(() => {
    const relatedToType = searchParams.get('related_to_type');
    const relatedToId = searchParams.get('related_to_id');
    
    if (relatedToType && relatedToId) {
      setDrawerMode('create');
      setDrawerInitialData(undefined);
      setLockRelation({ related_to_type: relatedToType, related_to_id: relatedToId });
      setIsDrawerOpen(true);
    }
  }, [searchParams]);

  const queryParams: Record<string, unknown> = {
    skip: (page - 1) * pageSize,
    limit: pageSize,
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(priorityFilter ? { priority: priorityFilter } : {}),
    ...(activeTab === 'My Tasks' && authData?.id ? { assigned_to: authData.id } : {}),
    ...(search.trim() ? { search: search.trim() } : {}),
  };

  const { data: tasksData, isLoading, error } = useTasks(queryParams);

  if (isLoading) return <div style={{ padding: 48, textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, color: '#6b7280' }}><Loader2 size={18} className="animate-spin" /> Loading tasks...</div>;
  if (error) return <div style={{ padding: 48, textAlign: 'center' }}><AlertCircle size={32} color="#dc2626" style={{ marginBottom: 8 }} /><div>Failed to load tasks</div></div>;

  const rawTasks = (tasksData?.data ?? []) as TaskResponse[];
  const tasks = activeTab === 'Overdue'
    ? rawTasks.filter((t) => t.due_date && new Date(t.due_date) < new Date() && t.status !== 'Completed')
    : rawTasks;
  const total = tasksData?.meta?.total ?? 0;
  const totalPages = Math.ceil(total / pageSize);

  const handleCreateTask = () => {
    setDrawerMode('create');
    setDrawerInitialData(undefined);
    setLockRelation(undefined);
    setIsDrawerOpen(true);
  };

  const handleCloseDrawer = () => {
    setDrawerInitialData(undefined);
    setLockRelation(undefined);
    setIsDrawerOpen(false);
  };

  const handleToggleComplete = (task: TaskResponse) => {
    updateTaskById.mutate({
      id: task.id,
      data: { status: task.status === 'Completed' ? 'Pending' : 'Completed' },
      version: task.version,
    });
  };

  const users = usersData?.data ?? [];
  const userNameById = new Map<string, string>(
    users.map((u: any) => [u.id, ([u.first_name, u.last_name].filter(Boolean).join(' ').trim() || u.email || u.id)]),
  );

  const getRelatedToLink = (type: string, id: string) => {
    if (type === 'Lead') return `/leads/${id}`;
    if (type === 'Deal') return `/deals/${id}`;
    if (type === 'Customer') return `/customers/${id}`;
    if (type === 'Ticket') return `/tickets/${id}`;
    return null;
  };

  const handleRowClick = (task: TaskResponse) => {
    setDrawerMode('edit');
    setDrawerInitialData(task);
    setLockRelation(undefined);
    setIsDrawerOpen(true);
  };

  const handleDeleteClick = (task: TaskResponse) => {
    setTaskToDelete(task);
    setDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = () => {
    if (taskToDelete) {
      deleteTask.mutate(taskToDelete.id);
    }
  };

  if (!canRead) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', gap: '16px', padding: '24px' }}>
        <div style={{ fontSize: '48px' }}>🔒</div>
        <h2 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>Access Denied</h2>
        <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, textAlign: 'center', maxWidth: '400px' }}>
          You do not have permission to access Tasks. Please contact your administrator.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Tasks</h1>
          <p className="crm-page-subtitle">Manage and track your pending action items.</p>
        </div>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <div style={{ position: 'relative', width: 240 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
            <input
              className="crm-filter-input"
              style={{ width: '100%', paddingLeft: 32 }}
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {canWrite && (
            <button className="crm-btn crm-btn-primary" onClick={handleCreateTask}>
              <Plus size={14} /> Create Task
            </button>
          )}
        </div>
      </div>

      {/* Filter Row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#fff', padding: 12, borderRadius: 8, border: '1px solid #e5e7eb', marginTop: 24, marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ display: 'flex', background: '#f3f4f6', padding: 4, borderRadius: 6 }}>
            {(['All Tasks', 'My Tasks', 'Overdue'] as const).map(tab => (
              <div key={tab} style={{
                padding: '6px 16px', fontSize: 13, fontWeight: 500, borderRadius: 4, cursor: 'pointer',
                background: activeTab === tab ? '#2563eb' : 'transparent',
                color: activeTab === tab ? 'white' : '#4b5563',
              }} onClick={() => setActiveTab(tab)}>
                {tab}
              </div>
            ))}
          </div>

          <div style={{ width: 1, height: 24, background: '#e5e7eb' }} />

          <select className="crm-filter-select" style={{ border: 'none', background: 'transparent', fontWeight: 500 }}
            value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)}>
            <option value="">Priority: All</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Urgent">Urgent</option>
          </select>

          <select className="crm-filter-select" style={{ border: 'none', background: 'transparent', fontWeight: 500 }}
            value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">Status: All</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>
        </div>
      </div>

      {/* Table Box */}
      <div className="crm-table-wrap">
        <table className="crm-table">
          <thead>
            <tr>
              <th style={{ width: 40, paddingRight: 0 }}><input type="checkbox" style={{ borderRadius: 4, border: '1px solid #d1d5db' }} /></th>
              <th>TITLE</th>
              <th>DUE DATE</th>
              <th>PRIORITY</th>
              <th>STATUS</th>
              <th>ASSIGNED TO</th>
              <th>RELATED TO</th>
              {canDelete && <th style={{ width: 60 }}>ACTIONS</th>}
            </tr>
          </thead>
          <tbody>
            {tasks.map((t) => {
              const isOverdue = t.due_date && new Date(t.due_date) < new Date();
              const assignedToName = t.assigned_to ? userNameById.get(t.assigned_to) : undefined;
              const relatedLink = t.related_to_type && t.related_to_id ? getRelatedToLink(t.related_to_type, t.related_to_id) : null;
              return (
                <tr
                  key={t.id}
                  style={{ opacity: t.status === 'Completed' ? 0.6 : 1, cursor: 'pointer' }}
                  onClick={() => handleRowClick(t)}
                >
                  <td style={{ paddingRight: 0 }}>
                    {canWrite ? (
                      <input
                        type="checkbox"
                        checked={t.status === 'Completed'}
                        onChange={() => handleToggleComplete(t)}
                        onClick={(e) => e.stopPropagation()}
                        style={{ borderRadius: 4, border: '1px solid #d1d5db', accentColor: '#2563eb' }}
                      />
                    ) : (
                      <input
                        type="checkbox"
                        checked={t.status === 'Completed'}
                        disabled
                        onClick={(e) => e.stopPropagation()}
                        style={{ borderRadius: 4, border: '1px solid #d1d5db', accentColor: '#2563eb' }}
                      />
                    )}
                  </td>
                  <td>
                    <div style={{ fontWeight: 500, color: '#111827', fontSize: 13.5, textDecoration: t.status === 'Completed' ? 'line-through' : 'none' }}>
                      {t.title}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: isOverdue ? '#dc2626' : '#374151' }}>
                      {isOverdue && <AlertTriangle size={14} />}
                      {t.due_date ? new Date(t.due_date).toLocaleDateString() : '—'}
                    </div>
                  </td>
                  <td>
                    <span style={{
                      fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 12,
                      background: t.priority === 'High' || t.priority === 'Urgent' ? '#fee2e2' : t.priority === 'Medium' ? '#fef3c7' : '#e0e7ff',
                      color: t.priority === 'High' || t.priority === 'Urgent' ? '#b91c1c' : t.priority === 'Medium' ? '#b45309' : '#3730a3'
                    }}>
                      {t.priority}
                    </span>
                  </td>
                  <td>
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                      fontSize: 12, fontWeight: 500, padding: '4px 10px', borderRadius: 12,
                      background: t.status === 'Completed' ? '#d1fae5' : t.status === 'In Progress' ? '#e0e7ff' : '#f3f4f6',
                      color: t.status === 'Completed' ? '#065f46' : t.status === 'In Progress' ? '#3730a3' : '#4b5563'
                    }}>
                      <div style={{ width: 6, height: 6, borderRadius: '50%', background: t.status === 'Completed' ? '#10b981' : t.status === 'In Progress' ? '#4f46e5' : '#9ca3af' }} />
                      {t.status}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div className="crm-avatar" style={{ width: 24, height: 24, fontSize: 10, background: '#e5e7eb', color: '#4b5563' }}>
                        {(assignedToName || t.assigned_to || '?').slice(0, 1)}
                      </div>
                      <span style={{ fontSize: 13, color: '#374151' }}>{assignedToName || t.assigned_to || '—'}</span>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#4b5563' }}>
                      {t.related_to_type && t.related_to_id && relatedLink ? (
                        <Link
                          to={relatedLink}
                          style={{ color: '#2563eb', textDecoration: 'none', fontWeight: 500 }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {t.related_to_type} ({t.related_to_id.substring(0, 8)}...)
                        </Link>
                      ) : t.related_to_type && t.related_to_id ? (
                        <span>{t.related_to_type} ({t.related_to_id.substring(0, 8)}...)</span>
                      ) : (
                        '—'
                      )}
                    </div>
                  </td>
                  {canDelete && (
                    <td>
                      <button
                        className="crm-btn crm-btn-ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteClick(t);
                        }}
                        style={{ padding: '4px 8px', color: '#dc2626' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Pagination footer */}
        <div style={{ padding: '12px 20px', borderTop: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 13, color: '#6b7280' }}>
            Showing {Math.min((page - 1) * pageSize + 1, total)} to {Math.min(page * pageSize, total)} of {total} entries
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            <button 
              className="crm-btn crm-btn-ghost" 
              style={{ background: 'white', border: '1px solid #e5e7eb', padding: '6px 12px', color: page === 1 ? '#9ca3af' : '#374151', cursor: page === 1 ? 'not-allowed' : 'pointer' }}
              onClick={() => page > 1 && setPage(page - 1)}
              disabled={page === 1}
            >
              Prev
            </button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
              const pageNum = i + 1;
              return (
                <button
                  key={pageNum}
                  className="crm-btn crm-btn-ghost"
                  style={{
                    background: pageNum === page ? '#2563eb' : 'white',
                    border: pageNum === page ? '1px solid #2563eb' : '1px solid #e5e7eb',
                    padding: '6px 12px',
                    color: pageNum === page ? 'white' : '#374151',
                    fontWeight: pageNum === page ? 600 : 400
                  }}
                  onClick={() => setPage(pageNum)}
                >
                  {pageNum}
                </button>
              );
            })}
            {totalPages > 5 && <span style={{ padding: '6px 4px', color: '#6b7280' }}>...</span>}
            <button 
              className="crm-btn crm-btn-ghost" 
              style={{ background: 'white', border: '1px solid #e5e7eb', padding: '6px 12px', color: page >= totalPages ? '#9ca3af' : '#374151', cursor: page >= totalPages ? 'not-allowed' : 'pointer' }}
              onClick={() => page < totalPages && setPage(page + 1)}
              disabled={page >= totalPages}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <TaskFormDrawer 
        isOpen={isDrawerOpen} 
        onClose={handleCloseDrawer}
        mode={drawerMode}
        initialData={drawerInitialData}
        lockRelation={lockRelation}
      />

      <ConfirmDialog
        isOpen={deleteConfirmOpen}
        onClose={() => {
          setDeleteConfirmOpen(false);
          setTaskToDelete(undefined);
        }}
        onConfirm={handleConfirmDelete}
        title="Delete Task"
        description={`Are you sure you want to delete "${taskToDelete?.title}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        variant="error"
      />
    </div>
  );
}
