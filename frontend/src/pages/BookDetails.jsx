import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Plus, Copy, BookOpen, BookmarkCheck } from 'lucide-react';
import { booksApi } from '../api/books';
import { copiesApi } from '../api/copies';
import LoadingState from '../components/common/LoadingState';
import ErrorState from '../components/common/ErrorState';
import StatusBadge from '../components/common/StatusBadge';
import Modal from '../components/common/Modal';

export default function BookDetails() {
  const { id } = useParams();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Add Copy modal
  const [isAddCopyOpen, setIsAddCopyOpen] = useState(false);
  const [copyBarcode, setCopyBarcode] = useState('');
  const [copyStatus, setCopyStatus] = useState('Available');
  const [copySubmitting, setCopySubmitting] = useState(false);
  const [copyError, setCopyError] = useState(null);

  const fetchBook = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await booksApi.get(id);
      setBook(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBook();
  }, [id]);

  const handleAddCopy = async (e) => {
    e.preventDefault();
    try {
      setCopySubmitting(true);
      setCopyError(null);
      await copiesApi.create({
        BookID: parseInt(id, 10),
        Barcode: copyBarcode.trim() || undefined,
        Status: copyStatus,
      });
      setIsAddCopyOpen(false);
      setCopyBarcode('');
      fetchBook();
    } catch (err) {
      setCopyError(err.message || 'Failed to create copy');
    } finally {
      setCopySubmitting(false);
    }
  };

  if (loading) return <LoadingState message="Loading book details..." />;
  if (error) return <ErrorState error={error} onRetry={fetchBook} />;
  if (!book) return null;

  return (
    <div>
      <div style={{ marginBottom: '1rem' }}>
        <Link to="/books" className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem' }}>
          <ArrowLeft size={14} /> Back to Books Catalogue
        </Link>
      </div>

      <div className="page-header">
        <div className="page-title-group">
          <h1>{book.Title}</h1>
          <p>Book ID: #{book.BookID} • ISBN: {book.ISBN || 'None'}</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary btn-sm" onClick={() => setIsAddCopyOpen(true)}>
            <Plus size={14} /> Add Physical Copy
          </button>
        </div>
      </div>

      <div className="detail-grid">
        {/* Book Metadata Sidebar */}
        <div className="detail-sidebar">
          <h2 style={{ fontSize: '0.9375rem', fontWeight: 600, marginBottom: '1rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.5rem' }}>
            Book Specifications
          </h2>

          <div className="detail-item">
            <span className="detail-label">Authors</span>
            <div className="detail-value">
              {book.authors && book.authors.length > 0 ? (
                <ul style={{ listStyle: 'none', padding: 0 }}>
                  {book.authors.map((a) => (
                    <li key={a.AuthorID}>
                      <Link to={`/authors/${a.AuthorID}`}>{a.AuthorName}</Link>
                    </li>
                  ))}
                </ul>
              ) : (
                'None recorded'
              )}
            </div>
          </div>

          <div className="detail-item">
            <span className="detail-label">Publisher</span>
            <div className="detail-value">{book.PublisherName || 'None assigned'}</div>
          </div>

          <div className="detail-item">
            <span className="detail-label">Category</span>
            <div className="detail-value">
              <span className="status-badge available">{book.CategoryName || 'Uncategorized'}</span>
            </div>
          </div>

          <div className="detail-item">
            <span className="detail-label">Publication Year & Edition</span>
            <div className="detail-value">{book.PublicationYear || 'N/A'} ({book.Edition || '1st'} ed.)</div>
          </div>

          <div className="detail-item">
            <span className="detail-label">Language</span>
            <div className="detail-value">{book.Language || 'English'}</div>
          </div>

          <div className="detail-item">
            <span className="detail-label">Active Reservations</span>
            <div className="detail-value">
              <span style={{ fontWeight: 600, color: 'var(--color-accent)' }}>
                {book.reservation_count} active member hold(s)
              </span>
            </div>
          </div>
        </div>

        {/* Physical Copies Section */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Copy size={16} />
              <span>Physical Item Copies ({book.copies?.length || 0})</span>
            </h2>
            <span style={{ fontSize: '0.8125rem', color: 'var(--color-success)', fontWeight: 600 }}>
              {book.available_copies} available to loan
            </span>
          </div>

          <div className="card-body" style={{ padding: 0 }}>
            {(!book.copies || book.copies.length === 0) ? (
              <p style={{ padding: '1.5rem', color: 'var(--color-text-muted)' }}>
                No physical copies currently registered for this book title.
              </p>
            ) : (
              <div className="table-responsive" style={{ border: 'none' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Copy ID</th>
                      <th>Barcode</th>
                      <th>Current Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {book.copies.map((copy) => (
                      <tr key={copy.CopyID}>
                        <td>
                          <strong>Copy #{copy.CopyID}</strong>
                        </td>
                        <td>
                          <code style={{ background: '#f1f5f9', padding: '0.2rem 0.4rem', borderRadius: '4px' }}>
                            {copy.Barcode || '—'}
                          </code>
                        </td>
                        <td>
                          <StatusBadge status={copy.Status} />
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

      {/* Add Copy Modal */}
      <Modal
        isOpen={isAddCopyOpen}
        onClose={() => setIsAddCopyOpen(false)}
        title={`Add Physical Copy for "${book.Title}"`}
      >
        <form onSubmit={handleAddCopy}>
          {copyError && <div className="alert alert-danger">{copyError}</div>}

          <div className="form-group">
            <label className="form-label">Barcode (Optional)</label>
            <input
              type="text"
              className="form-control"
              value={copyBarcode}
              onChange={(e) => setCopyBarcode(e.target.value)}
              placeholder="Leave blank for auto-generated barcode"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Initial Status</label>
            <select
              className="form-control"
              value={copyStatus}
              onChange={(e) => setCopyStatus(e.target.value)}
            >
              <option value="Available">Available</option>
              <option value="Maintenance">Maintenance</option>
            </select>
          </div>

          <div className="modal-footer" style={{ margin: '-1.25rem', marginTop: '1rem', padding: '0.75rem 1.25rem' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setIsAddCopyOpen(false)}
              disabled={copySubmitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={copySubmitting}>
              {copySubmitting ? 'Adding...' : 'Add Copy'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
