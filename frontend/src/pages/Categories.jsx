import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Eye, Tags, BookOpen } from 'lucide-react';
import { categoriesApi } from '../api/categories';
import DataTable from '../components/common/DataTable';
import SearchInput from '../components/common/SearchInput';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  // Add / Edit Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState({ CategoryName: '', Description: '' });
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // View Details Modal
  const [viewCategory, setViewCategory] = useState(null);

  // Delete
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await categoriesApi.list(search ? { search } : undefined);
      setCategories(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchCategories, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const handleOpenAdd = () => {
    setEditingCategory(null);
    setFormData({ CategoryName: '', Description: '' });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (cat) => {
    setEditingCategory(cat);
    setFormData({
      CategoryName: cat.CategoryName || '',
      Description: cat.Description || '',
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenView = async (id) => {
    try {
      const data = await categoriesApi.get(id);
      setViewCategory(data);
    } catch (err) {
      alert(err.message || 'Failed to load category details');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.CategoryName.trim()) {
      setFormError('Category name is required');
      return;
    }
    try {
      setSubmitting(true);
      setFormError(null);
      if (editingCategory) {
        await categoriesApi.update(editingCategory.CategoryID, formData);
      } else {
        await categoriesApi.create(formData);
      }
      setIsModalOpen(false);
      fetchCategories();
    } catch (err) {
      setFormError(err.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      setIsDeleting(true);
      setDeleteError(null);
      await categoriesApi.delete(deletingId);
      setDeletingId(null);
      fetchCategories();
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete category');
    } finally {
      setIsDeleting(false);
    }
  };

  const columns = [
    {
      header: 'Category Name',
      key: 'CategoryName',
      render: (cat) => (
        <div>
          <strong style={{ cursor: 'pointer', color: 'var(--color-accent)' }} onClick={() => handleOpenView(cat.CategoryID)}>
            {cat.CategoryName}
          </strong>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            Category ID: #{cat.CategoryID}
          </div>
        </div>
      ),
    },
    {
      header: 'Description',
      key: 'Description',
      render: (cat) => cat.Description || '—',
    },
    {
      header: 'Assigned Books',
      key: 'book_count',
      render: (cat) => (
        <span className="status-badge available" style={{ fontSize: '0.75rem' }}>
          {cat.book_count || 0} title(s)
        </span>
      ),
    },
    {
      header: 'Actions',
      key: 'actions',
      align: 'right',
      render: (cat) => (
        <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn-icon"
            onClick={() => handleOpenView(cat.CategoryID)}
            title="View Details"
          >
            <Eye size={16} />
          </button>
          <button
            type="button"
            className="btn-icon"
            onClick={() => handleOpenEdit(cat)}
            title="Edit Category"
          >
            <Edit2 size={16} />
          </button>
          <button
            type="button"
            className="btn-icon"
            style={{ color: 'var(--color-danger)' }}
            onClick={() => {
              setDeletingId(cat.CategoryID);
              setDeleteError(null);
            }}
            title="Delete Category"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div className="page-title-group">
          <h1>Categories & Classification</h1>
          <p>Organize books by academic and functional subjects.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={handleOpenAdd}>
            <Plus size={16} /> Add Category
          </button>
        </div>
      </div>

      {deleteError && <div className="alert alert-danger">{deleteError}</div>}

      <div className="toolbar">
        <div className="toolbar-left">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search categories..."
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={categories}
        keyField="CategoryID"
        isLoading={loading}
        error={error}
        onRetry={fetchCategories}
        emptyTitle="No categories found"
      />

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCategory ? 'Edit Category' : 'Add New Category'}
      >
        <form onSubmit={handleSubmit}>
          {formError && <div className="alert alert-danger">{formError}</div>}

          <div className="form-group">
            <label className="form-label">
              Category Name <span className="required">*</span>
            </label>
            <input
              type="text"
              className="form-control"
              required
              value={formData.CategoryName}
              onChange={(e) => setFormData({ ...formData, CategoryName: e.target.value })}
              placeholder="e.g. Distributed Systems"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-control"
              value={formData.Description}
              onChange={(e) => setFormData({ ...formData, Description: e.target.value })}
              placeholder="Detailed description of literature categorized under this topic"
            />
          </div>

          <div className="modal-footer" style={{ margin: '-1.25rem', marginTop: '1rem', padding: '0.75rem 1.25rem' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setIsModalOpen(false)}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : editingCategory ? 'Save Changes' : 'Create Category'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Modal */}
      <Modal
        isOpen={!!viewCategory}
        onClose={() => setViewCategory(null)}
        title={viewCategory ? `Category: ${viewCategory.CategoryName}` : 'Category Details'}
      >
        {viewCategory && (
          <div>
            <div style={{ marginBottom: '1rem', background: '#f8fafc', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
              <span className="detail-label">Description</span>
              <p style={{ marginTop: '0.25rem', fontSize: '0.875rem' }}>
                {viewCategory.Description || 'No description provided.'}
              </p>
            </div>

            <h3 style={{ fontSize: '0.9375rem', fontWeight: 600, marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <BookOpen size={16} /> Books in this Category ({viewCategory.books?.length || 0})
            </h3>

            {(!viewCategory.books || viewCategory.books.length === 0) ? (
              <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
                No books currently assigned to this category.
              </p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0 }}>
                {viewCategory.books.map((b) => (
                  <li
                    key={b.BookID}
                    style={{
                      padding: '0.5rem 0',
                      borderBottom: '1px solid var(--color-border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.875rem',
                    }}
                  >
                    <span>{b.Title}</span>
                    <span style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>
                      {b.PublicationYear || 'N/A'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deletingId}
        onClose={() => setDeletingId(null)}
        onConfirm={handleDelete}
        title="Delete Category"
        message="Are you sure you want to delete this category? This will be rejected if books currently belong to it."
        confirmText="Delete Category"
        isLoading={isDeleting}
      />
    </div>
  );
}
