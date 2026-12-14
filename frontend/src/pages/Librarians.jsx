import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, ShieldCheck } from 'lucide-react';
import { librariansApi } from '../api/librarians';
import DataTable from '../components/common/DataTable';
import SearchInput from '../components/common/SearchInput';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';

export default function Librarians() {
  const [librarians, setLibrarians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  // Add / Edit Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLibrarian, setEditingLibrarian] = useState(null);
  const [formData, setFormData] = useState({ Name: '', Email: '', Phone: '' });
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Delete
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchLibrarians = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await librariansApi.list(search ? { search } : undefined);
      setLibrarians(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchLibrarians, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const handleOpenAdd = () => {
    setEditingLibrarian(null);
    setFormData({ Name: '', Email: '', Phone: '' });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (lib) => {
    setEditingLibrarian(lib);
    setFormData({
      Name: lib.Name || '',
      Email: lib.Email || '',
      Phone: lib.Phone || '',
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.Name.trim()) {
      setFormError('Librarian name is required');
      return;
    }
    try {
      setSubmitting(true);
      setFormError(null);
      if (editingLibrarian) {
        await librariansApi.update(editingLibrarian.LibrarianID, formData);
      } else {
        await librariansApi.create(formData);
      }
      setIsModalOpen(false);
      fetchLibrarians();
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
      await librariansApi.delete(deletingId);
      setDeletingId(null);
      fetchLibrarians();
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete librarian');
    } finally {
      setIsDeleting(false);
    }
  };

  const columns = [
    {
      header: 'Librarian Name',
      key: 'Name',
      render: (lib) => (
        <div>
          <strong>{lib.Name}</strong>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            Staff ID: #{lib.LibrarianID}
          </div>
        </div>
      ),
    },
    {
      header: 'Email',
      key: 'Email',
      render: (lib) => lib.Email || '—',
    },
    {
      header: 'Phone',
      key: 'Phone',
      render: (lib) => lib.Phone || '—',
    },
    {
      header: 'Loans Issued',
      key: 'loans_issued_count',
      render: (lib) => (
        <span className="status-badge available" style={{ fontSize: '0.75rem' }}>
          {lib.loans_issued_count || 0} loan(s)
        </span>
      ),
    },
    {
      header: 'Actions',
      key: 'actions',
      align: 'right',
      render: (lib) => (
        <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn-icon"
            onClick={() => handleOpenEdit(lib)}
            title="Edit Librarian"
          >
            <Edit2 size={16} />
          </button>
          <button
            type="button"
            className="btn-icon"
            style={{ color: 'var(--color-danger)' }}
            onClick={() => {
              setDeletingId(lib.LibrarianID);
              setDeleteError(null);
            }}
            title="Delete Librarian"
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
          <h1>Library Staff & Administrators</h1>
          <p>Manage authenticated staff who authorize book issue transactions.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={handleOpenAdd}>
            <Plus size={16} /> Add Librarian
          </button>
        </div>
      </div>

      {deleteError && <div className="alert alert-danger">{deleteError}</div>}

      <div className="toolbar">
        <div className="toolbar-left">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search staff by name or email..."
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={librarians}
        keyField="LibrarianID"
        isLoading={loading}
        error={error}
        onRetry={fetchLibrarians}
        emptyTitle="No librarians found"
      />

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingLibrarian ? 'Edit Staff Member' : 'Add New Librarian'}
      >
        <form onSubmit={handleSubmit}>
          {formError && <div className="alert alert-danger">{formError}</div>}

          <div className="form-group">
            <label className="form-label">
              Staff Name <span className="required">*</span>
            </label>
            <input
              type="text"
              className="form-control"
              required
              value={formData.Name}
              onChange={(e) => setFormData({ ...formData, Name: e.target.value })}
              placeholder="e.g. Sunita Deshmukh"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-control"
              value={formData.Email}
              onChange={(e) => setFormData({ ...formData, Email: e.target.value })}
              placeholder="sunita@library.org"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Phone</label>
            <input
              type="text"
              className="form-control"
              value={formData.Phone}
              onChange={(e) => setFormData({ ...formData, Phone: e.target.value })}
              placeholder="+91-98111-22334"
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
              {submitting ? 'Saving...' : editingLibrarian ? 'Save Changes' : 'Add Librarian'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deletingId}
        onClose={() => setDeletingId(null)}
        onConfirm={handleDelete}
        title="Delete Librarian"
        message="Are you sure you want to delete this staff member? This will fail if historical loan records reference them."
        confirmText="Delete Librarian"
        isLoading={isDeleting}
      />
    </div>
  );
}
