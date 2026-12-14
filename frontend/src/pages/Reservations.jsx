import React, { useState, useEffect } from 'react';
import { BookmarkCheck, Plus, Trash2 } from 'lucide-react';
import { reservationsApi } from '../api/reservations';
import { membersApi } from '../api/members';
import { booksApi } from '../api/books';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';

export default function Reservations() {
  const [reservations, setReservations] = useState([]);
  const [members, setMembers] = useState([]);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Create Reservation Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ MemberID: '', BookID: '' });
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Cancel Reservation State
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState(null);

  const fetchReservations = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await reservationsApi.list();
      setReservations(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReservations();
    Promise.all([membersApi.list(), booksApi.list()])
      .then(([m, b]) => {
        setMembers(m);
        setBooks(b);
      })
      .catch(console.error);
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!formData.MemberID || !formData.BookID) {
      setFormError('Please select both a member and a book');
      return;
    }
    try {
      setSubmitting(true);
      setFormError(null);
      await reservationsApi.create({
        MemberID: parseInt(formData.MemberID, 10),
        BookID: parseInt(formData.BookID, 10),
      });
      setIsModalOpen(false);
      setFormData({ MemberID: '', BookID: '' });
      fetchReservations();
    } catch (err) {
      setFormError(err.message || 'Failed to place reservation');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    try {
      setCancelling(true);
      setCancelError(null);
      await reservationsApi.cancel(cancelTarget.MemberID, cancelTarget.BookID);
      setCancelTarget(null);
      fetchReservations();
    } catch (err) {
      setCancelError(err.message || 'Failed to cancel reservation');
    } finally {
      setCancelling(false);
    }
  };

  const columns = [
    {
      header: 'Member Name',
      key: 'MemberName',
      render: (r) => (
        <div>
          <strong style={{ color: 'var(--color-text-main)' }}>{r.MemberName}</strong>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            Member ID: #{r.MemberID} • {r.MemberEmail || 'No email'}
          </div>
        </div>
      ),
    },
    {
      header: 'Reserved Book Title',
      key: 'BookTitle',
      render: (r) => (
        <div>
          <span style={{ fontWeight: 600 }}>{r.BookTitle}</span>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            Book ID: #{r.BookID} • ISBN: {r.ISBN || 'None'}
          </div>
        </div>
      ),
    },
    {
      header: 'Relationship Details',
      key: 'rel',
      render: () => (
        <span className="status-badge loaned" style={{ fontSize: '0.75rem' }}>
          Reserves (M:N)
        </span>
      ),
    },
    {
      header: 'Actions',
      key: 'actions',
      align: 'right',
      render: (r) => (
        <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setCancelTarget(r);
              setCancelError(null);
            }}
          >
            Cancel Hold
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div className="page-title-group">
          <h1>Member Book Reservations</h1>
          <p>Many-to-many relationship tracking patron holds on catalogued titles.</p>
        </div>
        <div className="page-actions">
          <button
            className="btn btn-primary"
            onClick={() => {
              setFormData({ MemberID: members[0]?.MemberID || '', BookID: books[0]?.BookID || '' });
              setFormError(null);
              setIsModalOpen(true);
            }}
          >
            <Plus size={16} /> Place Reservation
          </button>
        </div>
      </div>

      {cancelError && <div className="alert alert-danger">{cancelError}</div>}

      <DataTable
        columns={columns}
        data={reservations}
        keyField={(r) => `${r.MemberID}-${r.BookID}`}
        isLoading={loading}
        error={error}
        onRetry={fetchReservations}
        emptyTitle="No active reservations"
        emptyDescription="Patrons currently have no books placed on hold."
      />

      {/* Place Reservation Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Place Book Reservation">
        <form onSubmit={handleCreate}>
          {formError && <div className="alert alert-danger">{formError}</div>}

          <div className="form-group">
            <label className="form-label">
              Member <span className="required">*</span>
            </label>
            <select
              className="form-control"
              required
              value={formData.MemberID}
              onChange={(e) => setFormData({ ...formData, MemberID: e.target.value })}
            >
              <option value="">Select Member</option>
              {members.map((m) => (
                <option key={m.MemberID} value={m.MemberID}>
                  {m.Name} (#{m.MemberID})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">
              Book to Reserve <span className="required">*</span>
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
                  {b.Title} (Book #{b.BookID})
                </option>
              ))}
            </select>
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
              {submitting ? 'Placing Hold...' : 'Create Reservation'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Cancel Reservation Confirmation */}
      <ConfirmDialog
        isOpen={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancel}
        title="Cancel Book Hold"
        message={`Are you sure you want to cancel the reservation of "${cancelTarget?.BookTitle}" for member "${cancelTarget?.MemberName}"?`}
        confirmText="Cancel Reservation"
        isLoading={cancelling}
      />
    </div>
  );
}
