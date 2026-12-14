import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Copy,
  Users,
  ArrowLeftRight,
  AlertOctagon,
  Receipt,
  Plus,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { dashboardApi } from '../api/dashboard';
import { loansApi } from '../api/loans';
import LoadingState from '../components/common/LoadingState';
import ErrorState from '../components/common/ErrorState';
import StatusBadge from '../components/common/StatusBadge';
import ConfirmDialog from '../components/common/ConfirmDialog';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Return loan quick action
  const [returnLoanId, setReturnLoanId] = useState(null);
  const [returning, setReturning] = useState(false);
  const [actionError, setActionError] = useState(null);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await dashboardApi.getStats();
      setStats(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleReturnLoan = async () => {
    if (!returnLoanId) return;
    try {
      setReturning(true);
      setActionError(null);
      await loansApi.returnLoan(returnLoanId);
      setReturnLoanId(null);
      fetchStats();
    } catch (err) {
      setActionError(err.message || 'Failed to return loan');
    } finally {
      setReturning(false);
    }
  };

  if (loading) return <LoadingState message="Loading dashboard metrics from database..." />;
  if (error) return <ErrorState error={error} onRetry={fetchStats} />;
  if (!stats) return null;

  const totalCopies = stats.total_copies || 1;
  const availPct = Math.round((stats.available_copies / totalCopies) * 100);
  const loanPct = Math.round((stats.loaned_copies / totalCopies) * 100);
  const maintPct = Math.round((stats.maintenance_copies / totalCopies) * 100);

  return (
    <div>
      <div className="page-header">
        <div className="page-title-group">
          <h1>Library Overview & Live Statistics</h1>
          <p>Real-time relational database state for books, circulation, and members.</p>
        </div>
        <div className="page-actions">
          <Link to="/loans" className="btn btn-primary btn-sm">
            <ArrowLeftRight size={14} /> Issue Book
          </Link>
          <Link to="/books" className="btn btn-secondary btn-sm">
            <Plus size={14} /> Add Book
          </Link>
        </div>
      </div>

      {actionError && <div className="alert alert-danger">{actionError}</div>}

      {/* KPI Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-info">
            <div className="stat-value">{stats.total_books}</div>
            <div className="stat-label">Book Titles</div>
          </div>
          <div className="stat-icon blue">
            <BookOpen size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <div className="stat-value">{stats.total_copies}</div>
            <div className="stat-label">Physical Copies</div>
          </div>
          <div className="stat-icon slate">
            <Copy size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <div className="stat-value">{stats.available_copies}</div>
            <div className="stat-label">Available Copies</div>
          </div>
          <div className="stat-icon green">
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <div className="stat-value">{stats.total_members}</div>
            <div className="stat-label">Registered Members</div>
          </div>
          <div className="stat-icon purple">
            <Users size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <div className="stat-value">{stats.active_loans}</div>
            <div className="stat-label">Active Loans</div>
          </div>
          <div className="stat-icon blue">
            <ArrowLeftRight size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <div className="stat-value">{stats.overdue_loans}</div>
            <div className="stat-label">Overdue Loans</div>
          </div>
          <div className="stat-icon red">
            <AlertOctagon size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <div className="stat-value">₹{stats.unpaid_fines_amount.toFixed(2)}</div>
            <div className="stat-label">Unpaid Fines ({stats.unpaid_fines_count})</div>
          </div>
          <div className="stat-icon amber">
            <Receipt size={20} />
          </div>
        </div>
      </div>

      {/* Physical Copies Inventory Status Visualization */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Physical Inventory Distribution</h2>
          <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>
            Total Catalogued Items: <strong>{stats.total_copies}</strong>
          </span>
        </div>
        <div className="card-body">
          <div className="progress-bar-stack">
            <div
              className="progress-segment available"
              style={{ width: `${availPct}%` }}
              title={`Available: ${stats.available_copies} (${availPct}%)`}
            />
            <div
              className="progress-segment loaned"
              style={{ width: `${loanPct}%` }}
              title={`Loaned: ${stats.loaned_copies} (${loanPct}%)`}
            />
            <div
              className="progress-segment maintenance"
              style={{ width: `${maintPct}%` }}
              title={`Maintenance: ${stats.maintenance_copies} (${maintPct}%)`}
            />
          </div>

          <div className="inventory-legend">
            <div className="legend-item">
              <span className="legend-dot" style={{ backgroundColor: 'var(--color-success)' }} />
              <span>Available ({stats.available_copies})</span>
            </div>
            <div className="legend-item">
              <span className="legend-dot" style={{ backgroundColor: 'var(--color-info)' }} />
              <span>Loaned ({stats.loaned_copies})</span>
            </div>
            <div className="legend-item">
              <span className="legend-dot" style={{ backgroundColor: 'var(--color-warning)' }} />
              <span>Under Maintenance ({stats.maintenance_copies})</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tables: Overdue Loans & Recent Loans */}
      <div className="dashboard-grid">
        {/* Overdue Loans */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertOctagon size={16} color="#ef4444" />
              <span>Overdue Active Loans</span>
            </h2>
            <Link to="/loans?status=overdue" className="btn btn-secondary btn-sm">
              View All
            </Link>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {stats.overdue_loans_list.length === 0 ? (
              <p style={{ padding: '1.5rem', color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
                No active loans are currently overdue.
              </p>
            ) : (
              <div className="table-responsive" style={{ border: 'none' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Book</th>
                      <th>Borrower</th>
                      <th>Due Date</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.overdue_loans_list.map((loan) => (
                      <tr key={loan.LoanID}>
                        <td>
                          <strong>{loan.BookTitle}</strong>
                          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                            Copy #{loan.CopyID} ({loan.Barcode || 'No Barcode'})
                          </div>
                        </td>
                        <td>{loan.MemberName}</td>
                        <td style={{ color: 'var(--color-danger)', fontWeight: 600 }}>{loan.DueDate}</td>
                        <td>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => setReturnLoanId(loan.LoanID)}
                          >
                            Return
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Recent Loan Activity */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Loan Activity</h2>
            <Link to="/loans" className="btn btn-secondary btn-sm">
              View All
            </Link>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {stats.recent_loans.length === 0 ? (
              <p style={{ padding: '1.5rem', color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
                No recent loan activity found.
              </p>
            ) : (
              <div className="table-responsive" style={{ border: 'none' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Book</th>
                      <th>Member</th>
                      <th>Issued</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.recent_loans.map((loan) => (
                      <tr key={loan.LoanID}>
                        <td>{loan.BookTitle}</td>
                        <td>{loan.MemberName}</td>
                        <td>{loan.IssueDate}</td>
                        <td>
                          <StatusBadge
                            status={loan.is_active ? (loan.is_overdue ? 'Overdue' : 'Active') : 'Returned'}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={!!returnLoanId}
        onClose={() => setReturnLoanId(null)}
        onConfirm={handleReturnLoan}
        title="Confirm Book Return"
        message="Recording this return will update the physical copy status to Available and save the return date to the permanent loan history."
        confirmText="Confirm Return"
        isDestructive={false}
        isLoading={returning}
      />
    </div>
  );
}
