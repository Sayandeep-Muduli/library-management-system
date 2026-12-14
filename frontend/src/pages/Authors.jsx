import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Eye, BookOpen } from 'lucide-react';
import { authorsApi } from '../api/authors';
import DataTable from '../components/common/DataTable';
import SearchInput from '../components/common/SearchInput';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';

export default function Authors() {
  const [authors, setAuthors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  // Add / Edit Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAuthor, setEditingAuthor] = useState(null);
  const [formData, setFormData] = useState({ AuthorName: '', Phone: '', DateOfBirth: '' });
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // View Details Modal
  const [viewAuthor, setViewAuthor] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);

  // Delete
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchAuthors = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await authorsApi.list(search ? { search } : undefined);
      setAuthors(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchAuthors, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const handleOpenAdd = () => {
    setEditingAuthor(null);
    setFormData({ AuthorName: '', Phone: '', DateOfBirth: '' });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (author) => {
    setEditingAuthor(author);
    setFormData({
      AuthorName: author.AuthorName || '',
      Phone: author.Phone || '',
      DateOfBirth: author.DateOfBirth || '',
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenView = async (authorId) => {
    try {
      setViewLoading(true);
      const data = await authorsApi.get(authorId);
      setViewAuthor(data);
    } catch (err) {
      alert(err.message || 'Failed to load author details');
    } finally {
      setViewLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.AuthorName.trim()) {
      setFormError('Author name is required');
      return;
    }
    try {
      setSubmitting(true);
      setFormError(null);
      if (editingAuthor) {
        await authorsApi.update(editingAuthor.AuthorID, formData);
      } else {
        await authorsApi.create(formData);
      }
      setIsModalOpen(false);
      fetchAuthors();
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
      await authorsApi.delete(deletingId);
      setDeletingId(null);
      fetchAuthors();
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete author');
    } finally {
      setIsDeleting(false);
    }
  };

  const columns = [
    {
      header: 'Author Name',
      key: 'AuthorName',
      render: (author) => (
        <div>
          <strong style={{ cursor: 'pointer', color: 'var(--color-accent)' }} onClick={() => handleOpenView(author.AuthorID)}>
            {author.AuthorName}
          </strong>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            Author ID: #{author.AuthorID}
          </div>
        </div>
      ),
    },
    {
      header: 'Phone',
      key: 'Phone',
      render: (author) => author.Phone || '—',
    },
    {
      header: 'Date of Birth',
      key: 'DateOfBirth',
      render: (author) => author.DateOfBirth || '—',
    },
    {
      header: 'Catalogue Books',
      key: 'book_count',
      render: (author) => (
        <span className="status-badge active" style={{ fontSize: '0.75rem' }}>
          {author.book_count || 0} title(s)
        </span>
      ),
    },
    {
      header: 'Actions',
      key: 'actions',
      align: 'right',
      render: (author) => (
        <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn-icon"
            onClick={() => handleOpenView(author.AuthorID)}
            title="View Details & Books"
          >
            <Eye size={16} />
          </button>
          <button
            type="button"
            className="btn-icon"
            onClick={() => handleOpenEdit(author)}
            title="Edit Author"
          >
            <Edit2 size={16} />
          </button>
          <button
            type="button"
            className="btn-icon"
            style={{ color: 'var(--color-danger)' }}
            onClick={() => {
              setDeletingId(author.AuthorID);
              setDeleteError(null);
            }}
            title="Delete Author"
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
          <h1>Authors Management</h1>
          <p>Register authors and track bibliographic writings across the catalogue.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={handleOpenAdd}>
            <Plus size={16} /> Add Author
          </button>
        </div>
      </div>

      {deleteError && <div className="alert alert-danger">{deleteError}</div>}

      <div className="toolbar">
        <div className="toolbar-left">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search authors by name or phone..."
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={authors}
        keyField="AuthorID"
        isLoading={loading}
        error={error}
        onRetry={fetchAuthors}
        emptyTitle="No authors found"
      />

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingAuthor ? 'Edit Author' : 'Add New Author'}
      >
        <form onSubmit={handleSubmit}>
          {formError && <div className="alert alert-danger">{formError}</div>}

          <div className="form-group">
            <label className="form-label">
              Author Name <span className="required">*</span>
            </label>
            <input
              type="text"
              className="form-control"
              required
              value={formData.AuthorName}
              onChange={(e) => setFormData({ ...formData, AuthorName: e.target.value })}
              placeholder="e.g. Donald Knuth"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Phone Number</label>
            <input
              type="text"
              className="form-control"
              value={formData.Phone}
              onChange={(e) => setFormData({ ...formData, Phone: e.target.value })}
              placeholder="+1-555-0100"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Date of Birth</label>
            <input
              type="date"
              className="form-control"
              value={formData.DateOfBirth}
              onChange={(e) => setFormData({ ...formData, DateOfBirth: e.target.value })}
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
              {submitting ? 'Saving...' : editingAuthor ? 'Save Changes' : 'Create Author'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Author Details Modal */}
      <Modal
        isOpen={!!viewAuthor}
        onClose={() => setViewAuthor(null)}
        title={viewAuthor ? `Author: ${viewAuthor.AuthorName}` : 'Author Details'}
      >
        {viewAuthor && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.25rem', background: '#f8fafc', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
              <div>
                <span className="detail-label">Phone</span>
                <div style={{ fontWeight: 500 }}>{viewAuthor.Phone || '—'}</div>
              </div>
              <div>
                <span className="detail-label">Date of Birth</span>
                <div style={{ fontWeight: 500 }}>{viewAuthor.DateOfBirth || '—'}</div>
              </div>
            </div>

            <h3 style={{ fontSize: '0.9375rem', fontWeight: 600, marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <BookOpen size={16} /> Books Written ({viewAuthor.books?.length || 0})
            </h3>

            {(!viewAuthor.books || viewAuthor.books.length === 0) ? (
              <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
                No books currently recorded in the library catalogue for this author.
              </p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0 }}>
                {viewAuthor.books.map((b) => (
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
        title="Delete Author"
        message="Are you sure you want to delete this author? This will be rejected if the author is linked to books in the library."
        confirmText="Delete Author"
        isLoading={isDeleting}
      />
    </div>
  );
}
