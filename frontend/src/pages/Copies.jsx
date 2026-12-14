import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit3, Filter } from 'lucide-react';
import { copiesApi } from '../api/copies';
import { booksApi } from '../api/books';
import DataTable from '../components/common/DataTable';
import StatusBadge from '../components/common/StatusBadge';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import SearchInput from '../components/common/SearchInput';

export default function Copies() {
  const [copies, setCopies] = useState([]);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [bookFilter, setBookFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [barcodeSearch, setBarcodeSearch] = useState('');

  // Add Copy modal
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [formData, setFormData] = useState({ BookID: '', Barcode: '', Status: 'Available' });
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Status Change modal
  const [statusTarget, setStatusTarget] = useState(null);
  const [newStatus, setNewStatus] = useState('Available');
  const [statusError, setStatusError] = useState(null);
  const [statusSubmitting, setStatusSubmitting] = useState(false);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchCopies = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = {};
      if (bookFilter) params.book_id = bookFilter;
      if (statusFilter) params.status = statusFilter;
      if (barcodeSearch) params.barcode = barcodeSearch;
      const data = await copiesApi.list(params);
      setCopies(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    booksApi.list().then(setBooks).catch(console.error);
  }, []);

  useEffect(() => {
    const timer = setTimeout(fetchCopies, 250);
    return () => clearTimeout(timer);
  }, [bookFilter, statusFilter, barcodeSearch]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!formData.BookID) {
      setFormError('Please select a book');
      return;
    }
    try {
      setSubmitting(true);
      setFormError(null);
      await copiesApi.create({
        BookID: parseInt(formData.BookID, 10),
        Barcode: formData.Barcode.trim() || undefined,
        Status: formData.Status,
      });
      setIsAddOpen(false);
      setFormData({ BookID: '', Barcode: '', Status: 'Available' });
      fetchCopies();
    } catch (err) {
      setFormError(err.message || 'Failed to create copy');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!statusTarget) return;
    try {
      setStatusSubmitting(true);
      setStatusError(null);
      await copiesApi.updateStatus(statusTarget.BookID, statusTarget.CopyID, newStatus);
      setStatusTarget(null);
      fetchCopies();
    } catch (err) {
      setStatusError(err.message || 'Failed to update copy status');
    } finally {
      setStatusSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      setDeleteError(null);
      await copiesApi.delete(deleteTarget.BookID, deleteTarget.CopyID);
      setDeleteTarget(null);
      fetchCopies();
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete copy');
    } finally {
      setIsDeleting(false);
    }
  };

  const columns = [
    {
      header: 'Book Title',
      key: 'BookTitle',
      render: (row) => (
        <div>
          <span style={{ fontWeight: 600 }}>{row.BookTitle}</span>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            Book ID: #{row.BookID}
          </div>
        </div>
      ),
    },
    {
      header: 'Copy ID',
      key: 'CopyID',
      render: (row) => <strong>#{row.CopyID}</strong>,
    },
    {
      header: 'Barcode',
      key: 'Barcode',
      render: (row) => (
        <code style={{ background: '#f1f5f9', padding: '0.2rem 0.4rem', borderRadius: '4px' }}>
          {row.Barcode || '—'}
        </code>
      ),
    },
    {
      header: 'Status',
      key: 'Status',
      render: (row) => <StatusBadge status={row.Status} />,
    },
    {
      header: 'Actions',
      key: 'actions',
      align: 'right',
      render: (row) => (
        <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setStatusTarget(row);
              setNewStatus(row.Status);
              setStatusError(null);
            }}
          >
            Change Status
          </button>
          <button
            type="button"
            className="btn-icon"
            style={{ color: 'var(--color-danger)' }}
            onClick={() => {
              setDeleteTarget(row);
              setDeleteError(null);
            }}
            title="Delete Copy"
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
          <h1>Physical Copies Management</h1>
          <p>Track and manage physical inventory, barcodes, and maintenance states.</p>
        </div>
        <div className="page-actions">
          <button
            className="btn btn-primary"
            onClick={() => {
              setFormData({ BookID: books[0]?.BookID || '', Barcode: '', Status: 'Available' });
              setFormError(null);
              setIsAddOpen(true);
            }}
          >
            <Plus size={16} /> Add Physical Copy
          </button>
        </div>
      </div>

      {deleteError && <div className="alert alert-danger">{deleteError}</div>}

      <div className="toolbar">
        <div className="toolbar-left">
          <SearchInput
            value={barcodeSearch}
            onChange={setBarcodeSearch}
            placeholder="Search by barcode..."
          />

          <select
            className="form-control"
            style={{ maxWidth: '240px' }}
            value={bookFilter}
            onChange={(e) => setBookFilter(e.target.value)}
          >
            <option value="">All Books</option>
            {books.map((b) => (
              <option key={b.BookID} value={b.BookID}>
                {b.Title}
              </option>
            ))}
          </select>

          <select
            className="form-control"
            style={{ maxWidth: '160px' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="Available">Available</option>
            <option value="Loaned">Loaned</option>
            <option value="Maintenance">Maintenance</option>
          </select>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={copies}
        keyField={(row) => `${row.BookID}-${row.CopyID}`}
        isLoading={loading}
        error={error}
        onRetry={fetchCopies}
        emptyTitle="No physical copies found"
      />

      {/* Add Copy Modal */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Add Physical Copy">
        <form onSubmit={handleCreate}>
          {formError && <div className="alert alert-danger">{formError}</div>}

          <div className="form-group">
            <label className="form-label">
              Book <span className="required">*</span>
            </label>
            <select
              className="form-control"
              required
              value={formData.BookID}
              onChange={(e) => setFormData({ ...formData, BookID: e.target.value })}
            >
              <option value="">Select Book</option>
              {books.map((b) => (
                <option key={b.BookID} value={b.BookID}>
                  {b.Title}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Barcode (Optional)</label>
            <input
              type="text"
              className="form-control"
              value={formData.Barcode}
              onChange={(e) => setFormData({ ...formData, Barcode: e.target.value })}
              placeholder="Leave blank for automatic barcode generation"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Initial Status</label>
            <select
              className="form-control"
              value={formData.Status}
              onChange={(e) => setFormData({ ...formData, Status: e.target.value })}
            >
              <option value="Available">Available</option>
              <option value="Maintenance">Maintenance</option>
            </select>
          </div>

          <div className="modal-footer" style={{ margin: '-1.25rem', marginTop: '1rem', padding: '0.75rem 1.25rem' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setIsAddOpen(false)}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Adding...' : 'Add Copy'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Update Copy Status Modal */}
      <Modal
        isOpen={!!statusTarget}
        onClose={() => setStatusTarget(null)}
        title="Update Physical Copy Status"
      >
        <form onSubmit={handleUpdateStatus}>
          {statusError && <div className="alert alert-danger">{statusError}</div>}

          <div style={{ marginBottom: '1rem', fontSize: '0.875rem' }}>
            Updating copy <strong>#{statusTarget?.CopyID}</strong> of book{' '}
            <strong>"{statusTarget?.BookTitle}"</strong>.
          </div>

          <div className="form-group">
            <label className="form-label">Select New Status</label>
            <select
              className="form-control"
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
            >
              <option value="Available">Available</option>
              <option value="Maintenance">Maintenance</option>
            </select>
            <small style={{ display: 'block', marginTop: '0.375rem', color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>
              Note: To mark a copy as Loaned, please issue a loan. If an active loan is ongoing, returning the loan will restore Available status.
            </small>
          </div>

          <div className="modal-footer" style={{ margin: '-1.25rem', marginTop: '1rem', padding: '0.75rem 1.25rem' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setStatusTarget(null)}
              disabled={statusSubmitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={statusSubmitting}>
              {statusSubmitting ? 'Updating...' : 'Update Status'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Copy Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Physical Copy"
        message={`Are you sure you want to delete copy #${deleteTarget?.CopyID} of "${deleteTarget?.BookTitle}"? This will fail if historical or active loan records reference it.`}
        confirmText="Delete Copy"
        isLoading={isDeleting}
      />
    </div>
  );
}
