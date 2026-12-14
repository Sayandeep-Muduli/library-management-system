import React, { useState, useEffect } from 'react';
import { ArrowLeftRight, CheckCircle2, AlertOctagon, Plus, Filter } from 'lucide-react';
import { loansApi } from '../api/loans';
import { membersApi } from '../api/members';
import { librariansApi } from '../api/librarians';
import { booksApi } from '../api/books';
import { copiesApi } from '../api/copies';
import DataTable from '../components/common/DataTable';
import StatusBadge from '../components/common/StatusBadge';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';

export default function Loans() {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [memberFilter, setMemberFilter] = useState('');
  const [bookFilter, setBookFilter] = useState('');

  // Dropdowns data
  const [members, setMembers] = useState([]);
  const [librarians, setLibrarians] = useState([]);
  const [books, setBooks] = useState([]);
  const [availableCopies, setAvailableCopies] = useState([]);

  // Issue Book Modal State
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [issueForm, setIssueForm] = useState({
    MemberID: '',
    BookID: '',
    CopyID: '',
    LibrarianID: '',
    IssueDate: new Date().toISOString().split('T')[0],
    DueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  });
  const [issueError, setIssueError] = useState(null);
  const [submittingIssue, setSubmittingIssue] = useState(false);

  // Return Book State
  const [returnLoanId, setReturnLoanId] = useState(null);
  const [returning, setReturning] = useState(false);
  const [returnError, setReturnError] = useState(null);

  const fetchLoans = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (memberFilter) params.member_id = memberFilter;
      if (bookFilter) params.book_id = bookFilter;
      const data = await loansApi.list(params);
      setLoans(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadSelectData = async () => {
      try {
        const [m, lib, b] = await Promise.all([
          membersApi.list(),
          librariansApi.list(),
          booksApi.list(),
        ]);
        setMembers(m);
        setLibrarians(lib);
        setBooks(b);
      } catch (e) {
        console.error('Error loading reference dropdowns:', e);
      }
    };
    loadSelectData();
  }, []);

  useEffect(() => {
    fetchLoans();
  }, [statusFilter, memberFilter, bookFilter]);

  // When selected Book changes in Issue modal, load available physical copies
  const handleBookChange = async (bookId) => {
    setIssueForm((prev) => ({ ...prev, BookID: bookId, CopyID: '' }));
    if (!bookId) {
      setAvailableCopies([]);
      return;
    }
    try {
      const copies = await copiesApi.list({ book_id: bookId, status: 'Available' });
      setAvailableCopies(copies);
      if (copies.length > 0) {
        setIssueForm((prev) => ({ ...prev, CopyID: copies[0].CopyID }));
      }
    } catch (e) {
      console.error('Failed to load available copies:', e);
    }
  };

  const handleOpenIssue = () => {
    const today = new Date().toISOString().split('T')[0];
    const twoWeeks = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    setIssueForm({
      MemberID: members[0]?.MemberID || '',
      BookID: '',
      CopyID: '',
      LibrarianID: librarians[0]?.LibrarianID || '',
      IssueDate: today,
      DueDate: twoWeeks,
    });
    setAvailableCopies([]);
    setIssueError(null);
    setIsIssueModalOpen(true);
  };

  const handleIssueSubmit = async (e) => {
    e.preventDefault();
    if (!issueForm.MemberID) {
      setIssueError('Please select a member');
      return;
    }
    if (!issueForm.BookID || !issueForm.CopyID) {
      setIssueError('Please select a book and an available physical copy');
      return;
    }
    if (!issueForm.LibrarianID) {
      setIssueError('Please select the authorizing librarian');
      return;
    }
    if (issueForm.DueDate < issueForm.IssueDate) {
      setIssueError('Due date cannot be earlier than issue date');
      return;
    }

    try {
      setSubmittingIssue(true);
      setIssueError(null);
      await loansApi.create({
        MemberID: parseInt(issueForm.MemberID, 10),
        BookID: parseInt(issueForm.BookID, 10),
        CopyID: parseInt(issueForm.CopyID, 10),
        LibrarianID: parseInt(issueForm.LibrarianID, 10),
        IssueDate: issueForm.IssueDate,
        DueDate: issueForm.DueDate,
      });
      setIsIssueModalOpen(false);
      fetchLoans();
    } catch (err) {
      setIssueError(err.message || 'Failed to issue loan');
    } finally {
      setSubmittingIssue(false);
    }
  };

  const handleReturn = async () => {
    if (!returnLoanId) return;
    try {
      setReturning(true);
      setReturnError(null);
      await loansApi.returnLoan(returnLoanId);
      setReturnLoanId(null);
      fetchLoans();
    } catch (err) {
      setReturnError(err.message || 'Failed to process book return');
    } finally {
      setReturning(false);
    }
  };

  const columns = [
    {
      header: 'Loan ID',
      key: 'LoanID',
      render: (loan) => <strong>#{loan.LoanID}</strong>,
    },
    {
      header: 'Book & Physical Copy',
      key: 'book',
      render: (loan) => (
        <div>
          <span style={{ fontWeight: 600 }}>{loan.BookTitle}</span>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            Copy #{loan.CopyID} • Barcode: <code>{loan.Barcode || 'None'}</code>
          </div>
        </div>
      ),
    },
    {
      header: 'Member (Borrower)',
      key: 'MemberName',
      render: (loan) => (
        <div>
          <span>{loan.MemberName}</span>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            Member ID: #{loan.MemberID}
          </div>
        </div>
      ),
    },
    {
      header: 'Authorizing Staff',
      key: 'LibrarianName',
      render: (loan) => loan.LibrarianName || '—',
    },
    {
      header: 'Dates',
      key: 'dates',
      render: (loan) => (
        <div style={{ fontSize: '0.8125rem' }}>
          <div>Issued: {loan.IssueDate}</div>
          <div style={{ color: loan.is_overdue ? 'var(--color-danger)' : 'inherit', fontWeight: loan.is_overdue ? 600 : 400 }}>
            Due: {loan.DueDate}
          </div>
          {loan.ReturnDate && (
            <div style={{ color: 'var(--color-success)', fontSize: '0.75rem' }}>
              Returned: {loan.ReturnDate}
            </div>
          )}
        </div>
      ),
    },
    {
      header: 'Status',
      key: 'status',
      render: (loan) => (
        <StatusBadge
          status={loan.is_active ? (loan.is_overdue ? 'Overdue' : 'Active') : 'Returned'}
        />
      ),
    },
    {
      header: 'Action',
      key: 'action',
      align: 'right',
      render: (loan) => (
        <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
          {loan.is_active ? (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setReturnLoanId(loan.LoanID);
                setReturnError(null);
              }}
            >
              Return Book
            </button>
          ) : (
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-light)' }}>
              Completed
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
          <h1>Circulation & Book Loans</h1>
          <p>Issue copies to patrons, record returns, and enforce borrowing rules.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={handleOpenIssue}>
            <Plus size={16} /> Issue Book
          </button>
        </div>
      </div>

      {returnError && <div className="alert alert-danger">{returnError}</div>}

      <div className="toolbar">
        <div className="toolbar-left">
          <select
            className="form-control"
            style={{ maxWidth: '160px' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Loans</option>
            <option value="active">Active Only</option>
            <option value="overdue">Overdue Only</option>
            <option value="returned">Returned History</option>
          </select>

          <select
            className="form-control"
            style={{ maxWidth: '200px' }}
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
        </div>
      </div>

      <DataTable
        columns={columns}
        data={loans}
        keyField="LoanID"
        isLoading={loading}
        error={error}
        onRetry={fetchLoans}
        emptyTitle="No loan records found"
      />

      {/* Issue Book Modal */}
      <Modal isOpen={isIssueModalOpen} onClose={() => setIsIssueModalOpen(false)} title="Issue Book Copy">
        <form onSubmit={handleIssueSubmit}>
          {issueError && <div className="alert alert-danger">{issueError}</div>}

          <div className="form-group">
            <label className="form-label">
              Member (Borrower) <span className="required">*</span>
            </label>
            <select
              className="form-control"
              required
              value={issueForm.MemberID}
              onChange={(e) => setIssueForm({ ...issueForm, MemberID: e.target.value })}
            >
              <option value="">Select Member</option>
              {members.map((m) => (
                <option key={m.MemberID} value={m.MemberID}>
                  {m.Name} ({m.Email || m.Phone || `#${m.MemberID}`})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">
              Book Title <span className="required">*</span>
            </label>
            <select
              className="form-control"
              required
              value={issueForm.BookID}
              onChange={(e) => handleBookChange(e.target.value)}
            >
              <option value="">Select Book</option>
              {books.map((b) => (
                <option key={b.BookID} value={b.BookID}>
                  {b.Title} ({b.available_copies} available)
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">
              Physical Copy (Item Tracked) <span className="required">*</span>
            </label>
            <select
              className="form-control"
              required
              disabled={!issueForm.BookID || availableCopies.length === 0}
              value={issueForm.CopyID}
              onChange={(e) => setIssueForm({ ...issueForm, CopyID: e.target.value })}
            >
              {availableCopies.length === 0 ? (
                <option value="">
                  {issueForm.BookID ? 'No available copies for this book' : 'Select a book first'}
                </option>
              ) : (
                availableCopies.map((c) => (
                  <option key={c.CopyID} value={c.CopyID}>
                    Copy #{c.CopyID} (Barcode: {c.Barcode || 'None'}) - {c.Status}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">
              Authorizing Librarian <span className="required">*</span>
            </label>
            <select
              className="form-control"
              required
              value={issueForm.LibrarianID}
              onChange={(e) => setIssueForm({ ...issueForm, LibrarianID: e.target.value })}
            >
              <option value="">Select Staff</option>
              {librarians.map((lib) => (
                <option key={lib.LibrarianID} value={lib.LibrarianID}>
                  {lib.Name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Issue Date</label>
              <input
                type="date"
                className="form-control"
                value={issueForm.IssueDate}
                onChange={(e) => setIssueForm({ ...issueForm, IssueDate: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Due Date <span className="required">*</span></label>
              <input
                type="date"
                className="form-control"
                required
                value={issueForm.DueDate}
                onChange={(e) => setIssueForm({ ...issueForm, DueDate: e.target.value })}
              />
            </div>
          </div>

          <div className="modal-footer" style={{ margin: '-1.25rem', marginTop: '1rem', padding: '0.75rem 1.25rem' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setIsIssueModalOpen(false)}
              disabled={submittingIssue}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submittingIssue || availableCopies.length === 0}
            >
              {submittingIssue ? 'Issuing...' : 'Issue Book Copy'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Return Loan Dialog */}
      <ConfirmDialog
        isOpen={!!returnLoanId}
        onClose={() => setReturnLoanId(null)}
        onConfirm={handleReturn}
        title="Confirm Book Return"
        message="Recording this return will update the physical copy status to Available and record today's return date in the database."
        confirmText="Confirm Return"
        isDestructive={false}
        isLoading={returning}
      />
    </div>
  );
}
