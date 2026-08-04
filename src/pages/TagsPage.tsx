import { useState } from 'react';
import { Plus, Edit2, Trash2, X } from 'lucide-react';
import { useTags, useCreateTag, useUpdateTag, useDeleteTag } from '@/hooks/useTags';
import { usePermission } from '@/hooks/usePermission';
import { toast } from 'sonner';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';

export function TagsPage() {
  const canRead = usePermission('tags:read');
  const canWrite = usePermission('tags:write');
  const canDelete = usePermission('tags:delete');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTag, setEditingTag] = useState<any>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState('#3B82F6');
  const [description, setDescription] = useState('');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [tagToDelete, setTagToDelete] = useState<{ id: string; name: string } | null>(null);

  const { data: tagsData, isLoading } = useTags();
  const createTag = useCreateTag();
  const updateTag = useUpdateTag(editingTag?.id || '');
  const deleteTag = useDeleteTag();

  const tags = tagsData?.data ?? [];

  const handleCreate = () => {
    if (!name.trim()) return toast.error('Tag name is required');
    createTag.mutate({ name, color, description }, {
      onSuccess: () => {
        resetForm();
        setIsModalOpen(false);
      },
    });
  };

  const handleUpdate = () => {
    if (!name.trim()) return toast.error('Tag name is required');
    if (!editingTag?.version) return toast.error('Tag version not available');
    updateTag.mutate(
      { data: { name, color, description }, version: editingTag.version },
      {
        onSuccess: () => {
          resetForm();
          setIsModalOpen(false);
          setEditingTag(null);
        },
      }
    );
  };

  const handleDelete = (id: string, name: string) => {
    setTagToDelete({ id, name });
    setShowDeleteDialog(true);
  };

  const confirmDelete = () => {
    if (tagToDelete) {
      deleteTag.mutate(tagToDelete.id);
    }
    setShowDeleteDialog(false);
    setTagToDelete(null);
  };

  const handleEdit = (tag: any) => {
    setEditingTag(tag);
    setName(tag.name);
    setColor(tag.color || '#3B82F6');
    setDescription(tag.description || '');
    setIsModalOpen(true);
  };

  const resetForm = () => {
    setName('');
    setColor('#3B82F6');
    setDescription('');
    setEditingTag(null);
  };

  if (!canRead) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', gap: '16px', padding: '24px' }}>
        <div style={{ fontSize: '48px' }}>🔒</div>
        <h2 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>Access Denied</h2>
        <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, textAlign: 'center', maxWidth: '400px' }}>
          You do not have permission to access Tags. Please contact your administrator.
        </p>
      </div>
    );
  }

  const colorPresets = [
    '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
    '#EC4899', '#06B6D4', '#84CC16', '#F97316', '#6366F1',
  ];

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Tags</h1>
          <p className="crm-page-subtitle">Manage tags for organizing customers and leads.</p>
        </div>
        {canWrite && (
          <button className="crm-btn crm-btn-primary" onClick={() => setIsModalOpen(true)}>
            <Plus size={14} />
            Create Tag
          </button>
        )}
      </div>

      {isLoading ? (
        <div style={{ padding: 48, textAlign: 'center', color: '#6b7280' }}>Loading tags...</div>
      ) : tags.length === 0 ? (
        <div style={{ padding: 48, textAlign: 'center', color: '#6b7280' }}>
          No tags found. Create your first tag!
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 }}>
          {tags.map((tag: any) => (
            <div
              key={tag.id}
              style={{
                background: 'white',
                borderRadius: 8,
                border: '1px solid #e5e7eb',
                padding: 20,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: '50%',
                      background: tag.color || '#3B82F6',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      fontWeight: 600,
                      fontSize: 14,
                    }}
                  >
                    {tag.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, color: '#111827', fontSize: 14 }}>{tag.name}</div>
                    {tag.description && (
                      <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>{tag.description}</div>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  {canWrite && (
                    <button
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', padding: 4 }}
                      onClick={() => handleEdit(tag)}
                    >
                      <Edit2 size={14} />
                    </button>
                  )}
                  {canDelete && (
                    <button
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626', padding: 4 }}
                      onClick={() => handleDelete(tag.id, tag.name)}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: '#6b7280' }}>
                <span>Usage: {tag.usage_count || 0}</span>
                <div
                  style={{
                    width: 16,
                    height: 16,
                    borderRadius: 4,
                    background: tag.color || '#3B82F6',
                    border: '1px solid #e5e7eb',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      {isModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0, 0, 0, 0.5)' }} onClick={() => { setIsModalOpen(false); resetForm(); }} />
          <div style={{ position: 'relative', background: 'white', borderRadius: 8, width: 450, padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>
                {editingTag ? 'Edit Tag' : 'Create Tag'}
              </h3>
              <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }} onClick={() => { setIsModalOpen(false); resetForm(); }}>
                <X size={18} />
              </button>
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Tag Name *</label>
              <input
                className="crm-filter-input"
                style={{ width: '100%' }}
                placeholder="e.g. VIP Customer"
                value={name}
                onChange={e => setName(e.target.value)}
              />
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Color</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                {colorPresets.map(preset => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setColor(preset)}
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: '50%',
                      border: color === preset ? '3px solid #111827' : '2px solid #e5e7eb',
                      background: preset,
                      cursor: 'pointer',
                    }}
                  />
                ))}
              </div>
              <input
                type="color"
                value={color}
                onChange={e => setColor(e.target.value)}
                style={{ width: '100%', height: 40, cursor: 'pointer' }}
              />
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Description</label>
              <textarea
                style={{ width: '100%', minHeight: 80, border: '1px solid #d1d5db', borderRadius: 6, padding: '8px 12px', fontSize: 13, resize: 'vertical' }}
                placeholder="Optional description for this tag"
                value={description}
                onChange={e => setDescription(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button className="crm-btn crm-btn-ghost" onClick={() => { setIsModalOpen(false); resetForm(); }}>Cancel</button>
              <button
                className="crm-btn crm-btn-primary"
                onClick={editingTag ? handleUpdate : handleCreate}
                disabled={createTag.isPending || updateTag.isPending}
              >
                {createTag.isPending || updateTag.isPending ? 'Saving...' : editingTag ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        title="Delete Tag"
      >
        <div style={{ padding: '20px 0' }}>
          <p style={{ color: '#374151', marginBottom: 16 }}>
            Are you sure you want to delete tag "{tagToDelete?.name}"? This action cannot be undone.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setShowDeleteDialog(false)}>Cancel</Button>
            <Button variant="secondary" className="bg-red-600 text-white hover:bg-red-700" onClick={confirmDelete}>Delete</Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
