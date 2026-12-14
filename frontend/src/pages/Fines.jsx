import React, { useState, useEffect } from 'react';
import { Receipt, Plus, CheckCircle2, AlertCircle } from 'lucide-react';
import { finesApi } from '../api/fines';
import { loansApi } from '../api/loans';
import { membersApi } from '../api/members';
import DataTable from '../components/common/DataTable';
import StatusBadge from '../components/common/StatusBadge';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';

export default function Fines() {
  const [fines, setFines] = useState([]);
  const [loans, setLoans] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [memberFilter, setMemberFilter] = useState('');

  // Create Fine Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    LoanID: '',
    Amount: '',
    FineDate: new Date().toISOString().split('T')[0],
  });
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Pay Fine State
  const [payTarget, setPayTarget] = useState(null);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState(null);

  const fetchFines = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (memberFilter) params.member_id = memberFilter;
      const data = await finesApi.list(params);
      setFines(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFines();
  }, [statusFilter, memberFilter]);

  useEffect(() => {
    Promise.all([loansApi.list(), membersApi.list()])
      .then(([l, m]) => {
        setLoans(l);
        setMembers(m);
      })
      .catch(console.error);
  }, []);

  const handleOpenAdd = () => {
    setFormData({
      LoanID: loans[0]?.LoanID || '',
      Amount: '50.00',
      FineDate: new Date().toISOString().split('T')[0],
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!formData.LoanID) {
      setFormError('Please select a loan');
      return;
    }
    const amt = parseFloat(formData.Amount);
    if (isNaN(amt) || amt < 0) {
      setFormError('Amount must be a non-negative number');
      return;
    }

    try {
      setSubmitting(true);
      setFormError(null);
      await finesApi.create({
        LoanID: parseInt(formData.LoanID, 10),
        Amount: amt,
        FineDate: formData.FineDate,
      });
      setIsModalOpen(false);
      fetchFines();
    } catch (err) {
      setFormError(err.message || 'Failed to record fine');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePay = async () => {
    if (!payTarget) return;
    try {
      setPaying(true);
      setPayError(null);
      await finesApi.pay(payTarget.FineID);
      setPayTarget(null);
      fetchFines();
    } catch (err) {
      setPayError(err.message || 'Failed to record fine payment');
    } finally {
      setPaying(false);
    }
  };

  const columns = [
    {
      header: 'Fine ID',
      key: 'FineID',
      render: (f) => <strong>#{f.FineID}</strong>,
    },
    {
      header: 'Member (Patron)',
      key: 'MemberName',
      render: (f) => (
        <div>
          <span>{f.MemberName}</span>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            Member ID: #{f.MemberID}
          </div>
        </div>
      ),
    },
    {
      header: 'Loan & Book',
      key: 'book',
      render: (f) => (
        <div>
          <span style={{ fontWeight: 600 }}>{f.BookTitle}</span>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            Loan #{f.LoanID} • Copy #{f.CopyID}
          </div>
        </div>
      ),
    },
    {
      header: 'Fine Amount',
      key: 'Amount',
      render: (f) => (
        <div>
          <span style={{ fontWeight: 700, color: f.is_paid ? 'var(--color-success)' : 'var(--color-danger)', fontSize: '0.9375rem' }}>
            ₹{f.Amount.toFixed(2)}
          </span>
          <div style={{ fontSize: '0.6875rem', color: 'var(--color-text-muted)' }}>
            Library Overdue / Damage Fine
          </div>
        </div>
      ),
    },
    {
      header: 'Dates',
      key: 'dates',
      render: (f) => (
        <div style={{ fontSize: '0.8125rem' }}>
          <div>Assessed: {f.FineDate}</div>
          {f.PaymentDate ? (
            <div style={{ color: 'var(--color-success)', fontSize: '0.75rem' }}>
              Paid on: {f.PaymentDate}
            </div>
          ) : (
            <div style={{ color: 'var(--color-danger)', fontSize: '0.75rem' }}>
              Unpaid
            </div>
          )}
        </div>
      ),
    },
    {
      header: 'Status',
      key: 'status',
      render: (f) => <StatusBadge status={f.is_paid ? 'Paid' : 'Unpaid'} />,
    },
    {
      header: 'Actions',
      key: 'actions',
      align: 'right',
      render: (f) => (
        <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
          {!f.is_paid ? (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setPayTarget(f);
                setPayError(null);
              }}
            >
              Mark as Paid
            </button>
          ) : (
            <span style={{ fontSize: '0.75rem', color: 'var(--color-success)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
              <CheckCircle2 size={14} /> Settled
            </span>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div className="page-title-group">
          <h1>Library Fines & Financial Penalties</h1>
          <p>Assess and reconcile library late fees and damage liabilities in INR (₹).</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={handleOpenAdd}>
            <Plus size={16} /> Create Fine Record
          </button>
        </div>
      </div>

      {payError && <div className="alert alert-danger">{payError}</div>}

      <div className="toolbar">
        <div className="toolbar-left">
          <select
            className="form-control"
            style={{ maxWidth: '160px' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Fines</option>
            <option value="unpaid">Unpaid Only</option>
            <option value="paid">Paid Only</option>
          </select>

          <select
            className="form-control"
            style={{ maxWidth: '240px' }}
            value={memberFilter}
            onChange={(e) => setMemberFilter(e.target.value)}
          >
            <option value="">All Members</option>
            {members.map((m) => (
              <option key={m.MemberID} value={m.MemberID}>
                {m.Name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={fines}
        keyField="FineID"
        isLoading={loading}
        error={error}
        onRetry={fetchFines}
        emptyTitle="No fine records found"
      />

      {/* Create Fine Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Assess Library Fine">
        <form onSubmit={handleCreate}>
          {formError && <div className="alert alert-danger">{formError}</div>}

          <div className="form-group">
            <label className="form-label">
              Associated Loan <span className="required">*</span>
            </label>
            <select
              className="form-control"
              required
              value={formData.LoanID}
              onChange={(e) => setFormData({ ...formData, LoanID: e.target.value })}
            >
              <option value="">Select Borrowing Loan</option>
              {loans.map((l) => (
                <option key={l.LoanID} value={l.LoanID}>
                  Loan #{l.LoanID}: "{l.BookTitle}" - {l.MemberName} ({l.is_active ? 'Active' : 'Returned'})
                </option>
              ))}
            </select>
            <small style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>
              At most one fine record is permitted per borrowing loan in accordance with database constraints.
            </small>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">
                Fine Amount (INR ₹) <span className="required">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="form-control"
                required
                value={formData.Amount}
                onChange={(e) => setFormData({ ...formData, Amount: e.target.value })}
                placeholder="50.00"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Assessment Date</label>
              <input
                type="date"
                className="form-control"
                value={formData.FineDate}
                onChange={(e) => setFormData({ ...formData, FineDate: e.target.value })}
              />
            </div>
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
              {submitting ? 'Creating...' : 'Assess Fine'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Pay Fine Confirmation */}
      <ConfirmDialog
        isOpen={!!payTarget}
        onClose={() => setPayTarget(null)}
        onConfirm={handlePay}
        title="Record Fine Payment"
        message={`Confirm receipt of payment of ₹${payTarget?.Amount.toFixed(2)} for Fine #${payTarget?.FineID} from patron "${payTarget?.MemberName}"?`}
        confirmText="Confirm Payment"
        isDestructive={false}
        isLoading={paying}
      />
    </div>
  );
}
