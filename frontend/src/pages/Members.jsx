import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit2, Trash2, Eye, UserCheck, AlertCircle } from 'lucide-react';
import { membersApi } from '../api/members';
import DataTable from '../components/common/DataTable';
import SearchInput from '../components/common/SearchInput';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';

export default function Members() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  // Add / Edit Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [formData, setFormData] = useState({
    Name: '',
    Email: '',
    Phone: '',
    Address: '',
  });
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Delete
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchMembers = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await membersApi.list(search ? { search } : undefined);
      setMembers(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchMembers, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const handleOpenAdd = () => {
    setEditingMember(null);
    setFormData({ Name: '', Email: '', Phone: '', Address: '' });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (member) => {
    setEditingMember(member);
    setFormData({
      Name: member.Name || '',
      Email: member.Email || '',
      Phone: member.Phone || '',
      Address: member.Address || '',
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.Name.trim()) {
      setFormError('Member name is required');
      return;
    }
    try {
      setSubmitting(true);
      setFormError(null);
      if (editingMember) {
        await membersApi.update(editingMember.MemberID, formData);
      } else {
        await membersApi.create(formData);
      }
      setIsModalOpen(false);
      fetchMembers();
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
      await membersApi.delete(deletingId);
      setDeletingId(null);
      fetchMembers();
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete member');
    } finally {
      setIsDeleting(false);
    }
  };

  const columns = [
    {
      header: 'Member Name',
      key: 'Name',
      render: (m) => (
        <div>
          <Link to={`/members/${m.MemberID}`} style={{ fontWeight: 600 }}>
            {m.Name}
          </Link>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            Member ID: #{m.MemberID}
          </div>
        </div>
      ),
    },
    {
      header: 'Contact Info',
      key: 'contact',
      render: (m) => (
        <div style={{ fontSize: '0.8125rem' }}>
          <div>{m.Email || '—'}</div>
          <div style={{ color: 'var(--color-text-muted)' }}>{m.Phone || '—'}</div>
        </div>
      ),
    },
    {
      header: 'Address',
      key: 'Address',
      render: (m) => (
        <span style={{ fontSize: '0.8125rem' }}>{m.Address || '—'}</span>
      ),
    },
    {
      header: 'Active Loans',
      key: 'active_loans_count',
      render: (m) => (
        <span
          className={`status-badge ${m.active_loans_count > 0 ? 'loaned' : 'available'}`}
          style={{ fontSize: '0.75rem' }}
        >
          {m.active_loans_count} active
        </span>
      ),
    },
    {
      header: 'Unpaid Fines',
      key: 'unpaid_fines_amount',
      render: (m) => (
        <span
          style={{
            fontWeight: 600,
            color: m.unpaid_fines_amount > 0 ? 'var(--color-danger)' : 'var(--color-text-muted)',
            fontSize: '0.8125rem',
          }}
        >
          ₹{m.unpaid_fines_amount.toFixed(2)}
        </span>
      ),
    },
    {
      header: 'Actions',
      key: 'actions',
      align: 'right',
      render: (m) => (
        <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
          <Link to={`/members/${m.MemberID}`} className="btn-icon" title="View Member Profile">
            <Eye size={16} />
          </Link>
          <button
            type="button"
            className="btn-icon"
            onClick={() => handleOpenEdit(m)}
            title="Edit Member"
          >
            <Edit2 size={16} />
          </button>
          <button
            type="button"
            className="btn-icon"
            style={{ color: 'var(--color-danger)' }}
            onClick={() => {
              setDeletingId(m.MemberID);
              setDeleteError(null);
            }}
            title="Delete Member"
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
          <h1>Members Directory</h1>
          <p>Register patrons, monitor active borrowing privileges, and track fines.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={handleOpenAdd}>
            <Plus size={16} /> Register Member
          </button>
        </div>
      </div>

      {deleteError && <div className="alert alert-danger">{deleteError}</div>}

      <div className="toolbar">
        <div className="toolbar-left">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by name, email, or phone..."
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={members}
        keyField="MemberID"
        isLoading={loading}
        error={error}
        onRetry={fetchMembers}
        emptyTitle="No members found"
      />

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingMember ? 'Edit Member Details' : 'Register New Member'}
      >
        <form onSubmit={handleSubmit}>
          {formError && <div className="alert alert-danger">{formError}</div>}

          <div className="form-group">
            <label className="form-label">
              Full Name <span className="required">*</span>
            </label>
            <input
              type="text"
              className="form-control"
              required
              value={formData.Name}
              onChange={(e) => setFormData({ ...formData, Name: e.target.value })}
              placeholder="e.g. Aarav Sharma"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-control"
              value={formData.Email}
              onChange={(e) => setFormData({ ...formData, Email: e.target.value })}
              placeholder="aarav.sharma@example.edu"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Phone Number</label>
            <input
              type="text"
              className="form-control"
              value={formData.Phone}
              onChange={(e) => setFormData({ ...formData, Phone: e.target.value })}
              placeholder="+91-98765-43210"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Address</label>
            <textarea
              className="form-control"
              value={formData.Address}
              onChange={(e) => setFormData({ ...formData, Address: e.target.value })}
              placeholder="Residential address"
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
              {submitting ? 'Saving...' : editingMember ? 'Save Changes' : 'Register Member'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deletingId}
        onClose={() => setDeletingId(null)}
        onConfirm={handleDelete}
        title="Delete Member"
        message="Are you sure you want to delete this member? Deletion is strictly prevented if the member has active loans, historical borrowing records, or active reservations."
        confirmText="Delete Member"
        isLoading={isDeleting}
      />
    </div>
  );
}
