import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, ArrowLeftRight, Clock, BookmarkCheck, Receipt, CheckCircle } from 'lucide-react';
import { membersApi } from '../api/members';
import { loansApi } from '../api/loans';
import { reservationsApi } from '../api/reservations';
import { finesApi } from '../api/fines';
import LoadingState from '../components/common/LoadingState';
import ErrorState from '../components/common/ErrorState';
import StatusBadge from '../components/common/StatusBadge';
import ConfirmDialog from '../components/common/ConfirmDialog';

export default function MemberDetails() {
  const { id } = useParams();
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('active_loans');

  // Return Loan State
  const [returnLoanId, setReturnLoanId] = useState(null);
  const [returning, setReturning] = useState(false);

  // Cancel Reservation State
  const [cancelResBookId, setCancelResBookId] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  // Pay Fine State
  const [payFineId, setPayFineId] = useState(null);
  const [paying, setPaying] = useState(false);

  const [actionError, setActionError] = useState(null);

  const fetchMember = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await membersApi.get(id);
      setMember(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMember();
  }, [id]);

  const handleReturnLoan = async () => {
    if (!returnLoanId) return;
    try {
      setReturning(true);
      setActionError(null);
      await loansApi.returnLoan(returnLoanId);
      setReturnLoanId(null);
      fetchMember();
    } catch (err) {
      setActionError(err.message || 'Failed to return loan');
    } finally {
      setReturning(false);
    }
  };

  const handleCancelReservation = async () => {
    if (!cancelResBookId) return;
    try {
      setCancelling(true);
      setActionError(null);
      await reservationsApi.cancel(member.MemberID, cancelResBookId);
      setCancelResBookId(null);
      fetchMember();
    } catch (err) {
      setActionError(err.message || 'Failed to cancel reservation');
    } finally {
      setCancelling(false);
    }
  };

  const handlePayFine = async () => {
    if (!payFineId) return;
    try {
      setPaying(true);
      setActionError(null);
      await finesApi.pay(payFineId);
      setPayFineId(null);
      fetchMember();
    } catch (err) {
      setActionError(err.message || 'Failed to process fine payment');
    } finally {
      setPaying(false);
    }
  };

  if (loading) return <LoadingState message="Loading member profile..." />;
  if (error) return <ErrorState error={error} onRetry={fetchMember} />;
  if (!member) return null;

  return (
    <div>
      <div style={{ marginBottom: '1rem' }}>
        <Link to="/members" className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem' }}>
          <ArrowLeft size={14} /> Back to Members
        </Link>
      </div>

      <div className="page-header">
        <div className="page-title-group">
          <h1>{member.Name}</h1>
          <p>Member ID: #{member.MemberID} • {member.Email || 'No email registered'}</p>
        </div>
      </div>

      {actionError && <div className="alert alert-danger">{actionError}</div>}

      <div className="detail-grid">
        {/* Left Column: Member Details */}
        <div className="detail-sidebar">
          <h2 style={{ fontSize: '0.9375rem', fontWeight: 600, marginBottom: '1rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.5rem' }}>
            Patron Profile
          </h2>

          <div className="detail-item">
            <span className="detail-label">Email</span>
            <div className="detail-value">{member.Email || '—'}</div>
          </div>

          <div className="detail-item">
            <span className="detail-label">Phone</span>
            <div className="detail-value">{member.Phone || '—'}</div>
          </div>

          <div className="detail-item">
            <span className="detail-label">Address</span>
            <div className="detail-value">{member.Address || '—'}</div>
          </div>

          <div className="detail-item">
            <span className="detail-label">Unpaid Fines</span>
            <div className="detail-value" style={{ color: member.unpaid_fines_amount > 0 ? 'var(--color-danger)' : 'var(--color-success)', fontWeight: 600 }}>
              ₹{member.unpaid_fines_amount.toFixed(2)}
            </div>
          </div>
        </div>

        {/* Right Column: Tabbed Activity */}
        <div className="card">
          <div className="card-header" style={{ borderBottom: 'none', paddingBottom: 0 }}>
            <div className="tabs-header" style={{ width: '100%', margin: 0 }}>
              <button
                type="button"
                className={`tab-btn ${activeTab === 'active_loans' ? 'active' : ''}`}
                onClick={() => setActiveTab('active_loans')}
              >
                Active Loans ({member.active_loans?.length || 0})
              </button>
              <button
                type="button"
                className={`tab-btn ${activeTab === 'loan_history' ? 'active' : ''}`}
                onClick={() => setActiveTab('loan_history')}
              >
                Loan History ({member.loan_history?.length || 0})
              </button>
              <button
                type="button"
                className={`tab-btn ${activeTab === 'reservations' ? 'active' : ''}`}
                onClick={() => setActiveTab('reservations')}
              >
                Reservations ({member.reservations?.length || 0})
              </button>
              <button
                type="button"
                className={`tab-btn ${activeTab === 'fines' ? 'active' : ''}`}
                onClick={() => setActiveTab('fines')}
              >
                Unpaid Fines ({member.unpaid_fines?.length || 0})
              </button>
            </div>
          </div>

          <div className="card-body" style={{ padding: 0 }}>
            {/* Active Loans Tab */}
            {activeTab === 'active_loans' && (
              (!member.active_loans || member.active_loans.length === 0) ? (
                <p style={{ padding: '1.5rem', color: 'var(--color-text-muted)' }}>
                  No active loans currently borrowed.
                </p>
              ) : (
                <div className="table-responsive" style={{ border: 'none' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Book</th>
                        <th>Issued</th>
                        <th>Due Date</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {member.active_loans.map((loan) => (
                        <tr key={loan.LoanID}>
                          <td>
                            <strong>{loan.BookTitle}</strong>
                            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                              Copy #{loan.CopyID} ({loan.Barcode || '—'})
                            </div>
                          </td>
                          <td>{loan.IssueDate}</td>
                          <td style={{ color: loan.is_overdue ? 'var(--color-danger)' : 'inherit', fontWeight: loan.is_overdue ? 600 : 400 }}>
                            {loan.DueDate}
                          </td>
                          <td>
                            <StatusBadge status={loan.is_overdue ? 'Overdue' : 'Active'} />
                          </td>
                          <td>
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => setReturnLoanId(loan.LoanID)}
                            >
                              Return Copy
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {/* Loan History Tab */}
            {activeTab === 'loan_history' && (
              (!member.loan_history || member.loan_history.length === 0) ? (
                <p style={{ padding: '1.5rem', color: 'var(--color-text-muted)' }}>
                  No historical returned loans.
                </p>
              ) : (
                <div className="table-responsive" style={{ border: 'none' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Book</th>
                        <th>Issued</th>
                        <th>Due Date</th>
                        <th>Returned</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {member.loan_history.map((loan) => (
                        <tr key={loan.LoanID}>
                          <td>{loan.BookTitle}</td>
                          <td>{loan.IssueDate}</td>
                          <td>{loan.DueDate}</td>
                          <td>{loan.ReturnDate}</td>
                          <td>
                            <StatusBadge status="Returned" />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {/* Reservations Tab */}
            {activeTab === 'reservations' && (
              (!member.reservations || member.reservations.length === 0) ? (
                <p style={{ padding: '1.5rem', color: 'var(--color-text-muted)' }}>
                  No active reservations on record.
                </p>
              ) : (
                <div className="table-responsive" style={{ border: 'none' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Book Title</th>
                        <th>ISBN</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {member.reservations.map((res) => (
                        <tr key={res.BookID}>
                          <td>
                            <strong>{res.BookTitle}</strong>
                          </td>
                          <td>{res.ISBN || '—'}</td>
                          <td>
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => setCancelResBookId(res.BookID)}
                            >
                              Cancel Hold
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {/* Unpaid Fines Tab */}
            {activeTab === 'fines' && (
              (!member.unpaid_fines || member.unpaid_fines.length === 0) ? (
                <p style={{ padding: '1.5rem', color: 'var(--color-text-muted)' }}>
                  No unpaid library fines. Account is in good standing!
                </p>
              ) : (
                <div className="table-responsive" style={{ border: 'none' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Fine ID</th>
                        <th>Book</th>
                        <th>Amount</th>
                        <th>Fine Date</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {member.unpaid_fines.map((fine) => (
                        <tr key={fine.FineID}>
                          <td>#{fine.FineID}</td>
                          <td>{fine.BookTitle}</td>
                          <td style={{ color: 'var(--color-danger)', fontWeight: 600 }}>
                            ₹{fine.Amount.toFixed(2)}
                          </td>
                          <td>{fine.FineDate}</td>
                          <td>
                            <button
                              className="btn btn-primary btn-sm"
                              onClick={() => setPayFineId(fine.FineID)}
                            >
                              Mark as Paid
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}
          </div>
        </div>
      </div>

      {/* Return Loan Dialog */}
      <ConfirmDialog
        isOpen={!!returnLoanId}
        onClose={() => setReturnLoanId(null)}
        onConfirm={handleReturnLoan}
        title="Return Borrowed Copy"
        message="Record return of this book copy? Status will become Available in database."
        confirmText="Confirm Return"
        isDestructive={false}
        isLoading={returning}
      />

      {/* Cancel Reservation Dialog */}
      <ConfirmDialog
        isOpen={!!cancelResBookId}
        onClose={() => setCancelResBookId(null)}
        onConfirm={handleCancelReservation}
        title="Cancel Reservation"
        message="Cancel this reservation hold for the member?"
        confirmText="Cancel Reservation"
        isLoading={cancelling}
      />

      {/* Pay Fine Dialog */}
      <ConfirmDialog
        isOpen={!!payFineId}
        onClose={() => setPayFineId(null)}
        onConfirm={handlePayFine}
        title="Record Fine Payment"
        message="Record payment for this fine? Payment date will be permanently set to today."
        confirmText="Confirm Payment"
        isDestructive={false}
        isLoading={paying}
      />
    </div>
  );
}
