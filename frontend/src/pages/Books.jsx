import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Eye, Edit2, Trash2, BookOpen } from 'lucide-react';
import { booksApi } from '../api/books';
import { authorsApi } from '../api/authors';
import { publishersApi } from '../api/publishers';
import { categoriesApi } from '../api/categories';
import DataTable from '../components/common/DataTable';
import SearchInput from '../components/common/SearchInput';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import StatusBadge from '../components/common/StatusBadge';

export default function Books() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);

  // Dropdown reference data
  const [categories, setCategories] = useState([]);
  const [publishers, setPublishers] = useState([]);
  const [authors, setAuthors] = useState([]);

  // Create / Edit modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [formData, setFormData] = useState({
    Title: '',
    ISBN: '',
    Language: 'English',
    PublicationYear: '',
    Edition: '',
    PublisherID: '',
    CategoryID: '',
    author_ids: [],
    initial_copies: 1,
  });
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Delete modal state
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Load books
  const fetchBooks = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = {};
      if (search) params.search = search;
      if (categoryFilter) params.category_id = categoryFilter;
      if (availableOnly) params.available_only = true;
      const data = await booksApi.list(params);
      setBooks(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  // Load reference data
  useEffect(() => {
    const loadReferences = async () => {
      try {
        const [cats, pubs, auths] = await Promise.all([
          categoriesApi.list(),
          publishersApi.list(),
          authorsApi.list(),
        ]);
        setCategories(cats);
        setPublishers(pubs);
        setAuthors(auths);
      } catch (e) {
        console.error('Error loading dropdown references:', e);
      }
    };
    loadReferences();
  }, []);

  // Debounced search / filter reload
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchBooks();
    }, 250);
    return () => clearTimeout(timer);
  }, [search, categoryFilter, availableOnly]);

  const handleOpenAdd = () => {
    setEditingBook(null);
    setFormData({
      Title: '',
      ISBN: '',
      Language: 'English',
      PublicationYear: new Date().getFullYear(),
      Edition: '1st',
      PublisherID: publishers[0]?.PublisherID || '',
      CategoryID: categories[0]?.CategoryID || '',
      author_ids: [],
      initial_copies: 1,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (book) => {
    setEditingBook(book);
    setFormData({
      Title: book.Title || '',
      ISBN: book.ISBN || '',
      Language: book.Language || 'English',
      PublicationYear: book.PublicationYear || '',
      Edition: book.Edition || '',
      PublisherID: book.PublisherID || '',
      CategoryID: book.CategoryID || '',
      author_ids: (book.authors || []).map((a) => a.AuthorID),
      initial_copies: 0,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!formData.Title.trim()) {
      setFormError('Title is required');
      return;
    }

    try {
      setSubmitting(true);
      setFormError(null);
      const payload = {
        ...formData,
        PublicationYear: formData.PublicationYear ? parseInt(formData.PublicationYear, 10) : null,
        PublisherID: formData.PublisherID ? parseInt(formData.PublisherID, 10) : null,
        CategoryID: formData.CategoryID ? parseInt(formData.CategoryID, 10) : null,
        initial_copies: parseInt(formData.initial_copies, 10) || 0,
      };

      if (editingBook) {
        await booksApi.update(editingBook.BookID, payload);
      } else {
        await booksApi.create(payload);
      }
      setIsModalOpen(false);
      fetchBooks();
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
      await booksApi.delete(deletingId);
      setDeletingId(null);
      fetchBooks();
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete book');
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleAuthorSelection = (authorId) => {
    setFormData((prev) => {
      const exists = prev.author_ids.includes(authorId);
      return {
        ...prev,
        author_ids: exists
          ? prev.author_ids.filter((id) => id !== authorId)
          : [...prev.author_ids, authorId],
      };
    });
  };

  const columns = [
    {
      header: 'Title & ISBN',
      key: 'Title',
      render: (book) => (
        <div>
          <Link to={`/books/${book.BookID}`} style={{ fontWeight: 600 }}>
            {book.Title}
          </Link>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            ISBN: {book.ISBN || 'None'} • {book.PublicationYear || 'N/A'}
          </div>
        </div>
      ),
    },
    {
      header: 'Authors',
      key: 'authors',
      render: (book) => (
        <span style={{ fontSize: '0.8125rem' }}>
          {book.authors && book.authors.length > 0
            ? book.authors.map((a) => a.AuthorName).join(', ')
            : 'None'}
        </span>
      ),
    },
    {
      header: 'Publisher',
      key: 'PublisherName',
      render: (book) => book.PublisherName || '—',
    },
    {
      header: 'Category',
      key: 'CategoryName',
      render: (book) => (
        <span className="status-badge available" style={{ fontSize: '0.75rem' }}>
          {book.CategoryName || 'Uncategorized'}
        </span>
      ),
    },
    {
      header: 'Copies',
      key: 'copies',
      render: (book) => (
        <div style={{ fontSize: '0.8125rem' }}>
          <strong style={{ color: book.available_copies > 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>
            {book.available_copies}
          </strong>{' '}
          / {book.total_copies} avail
        </div>
      ),
    },
    {
      header: 'Actions',
      key: 'actions',
      align: 'right',
      render: (book) => (
        <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
          <Link
            to={`/books/${book.BookID}`}
            className="btn-icon"
            title="View Details"
          >
            <Eye size={16} />
          </Link>
          <button
            type="button"
            className="btn-icon"
            onClick={() => handleOpenEdit(book)}
            title="Edit Book"
          >
            <Edit2 size={16} />
          </button>
          <button
            type="button"
            className="btn-icon"
            style={{ color: 'var(--color-danger)' }}
            onClick={() => setDeletingId(book.BookID)}
            title="Delete Book"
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
          <h1>Books Catalogue</h1>
          <p>Manage books, author associations, publishers, and physical inventory.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={handleOpenAdd}>
            <Plus size={16} /> Add Book
          </button>
        </div>
      </div>

      {deleteError && <div className="alert alert-danger">{deleteError}</div>}

      {/* Filter Toolbar */}
      <div className="toolbar">
        <div className="toolbar-left">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by title, ISBN, author..."
          />

          <select
            className="form-control"
            style={{ maxWidth: '200px' }}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.CategoryID} value={c.CategoryID}>
                {c.CategoryName}
              </option>
            ))}
          </select>
        </div>

        <div className="toolbar-right">
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
            />
            <span>Available Copies Only</span>
          </label>
        </div>
      </div>

      {/* Data Table */}
      <DataTable
        columns={columns}
        data={books}
        keyField="BookID"
        isLoading={loading}
        error={error}
        onRetry={fetchBooks}
        emptyTitle="No books found"
        emptyDescription="Try adjusting your search criteria or add a new book to the catalogue."
      />

      {/* Add / Edit Book Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingBook ? 'Edit Book Details' : 'Add New Book to Catalogue'}
        size="lg"
      >
        <form onSubmit={handleFormSubmit}>
          {formError && <div className="alert alert-danger">{formError}</div>}

          <div className="form-group">
            <label className="form-label">
              Book Title <span className="required">*</span>
            </label>
            <input
              type="text"
              className="form-control"
              required
              value={formData.Title}
              onChange={(e) => setFormData({ ...formData, Title: e.target.value })}
              placeholder="e.g. Design Patterns: Elements of Reusable Object-Oriented Software"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">ISBN</label>
              <input
                type="text"
                className="form-control"
                value={formData.ISBN}
                onChange={(e) => setFormData({ ...formData, ISBN: e.target.value })}
                placeholder="e.g. 978-0201633610"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Publication Year</label>
              <input
                type="number"
                className="form-control"
                value={formData.PublicationYear}
                onChange={(e) => setFormData({ ...formData, PublicationYear: e.target.value })}
                placeholder="e.g. 1994"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Publisher</label>
              <select
                className="form-control"
                value={formData.PublisherID}
                onChange={(e) => setFormData({ ...formData, PublisherID: e.target.value })}
              >
                <option value="">Select Publisher (Optional)</option>
                {publishers.map((p) => (
                  <option key={p.PublisherID} value={p.PublisherID}>
                    {p.PublisherName}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select
                className="form-control"
                value={formData.CategoryID}
                onChange={(e) => setFormData({ ...formData, CategoryID: e.target.value })}
              >
                <option value="">Select Category (Optional)</option>
                {categories.map((c) => (
                  <option key={c.CategoryID} value={c.CategoryID}>
                    {c.CategoryName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Language</label>
              <input
                type="text"
                className="form-control"
                value={formData.Language}
                onChange={(e) => setFormData({ ...formData, Language: e.target.value })}
                placeholder="English"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Edition</label>
              <input
                type="text"
                className="form-control"
                value={formData.Edition}
                onChange={(e) => setFormData({ ...formData, Edition: e.target.value })}
                placeholder="e.g. 1st or 2nd"
              />
            </div>
          </div>

          {/* Multi-select Authors */}
          <div className="form-group">
            <label className="form-label">Associated Authors (Many-to-Many Writes Relationship)</label>
            <div
              style={{
                maxHeight: '140px',
                overflowY: 'auto',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                padding: '0.5rem',
                backgroundColor: '#ffffff',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '0.375rem',
              }}
            >
              {authors.map((a) => (
                <label
                  key={a.AuthorID}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.8125rem',
                    cursor: 'pointer',
                    padding: '0.25rem',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={formData.author_ids.includes(a.AuthorID)}
                    onChange={() => toggleAuthorSelection(a.AuthorID)}
                  />
                  <span>{a.AuthorName}</span>
                </label>
              ))}
            </div>
          </div>

          {!editingBook && (
            <div className="form-group">
              <label className="form-label">Initial Physical Copies to Generate</label>
              <input
                type="number"
                min="0"
                max="50"
                className="form-control"
                value={formData.initial_copies}
                onChange={(e) => setFormData({ ...formData, initial_copies: e.target.value })}
              />
              <small style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>
                Creates physical tracking items in Book_Copy table with unique barcodes.
              </small>
            </div>
          )}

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
              {submitting ? 'Saving...' : editingBook ? 'Save Changes' : 'Create Book'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deletingId}
        onClose={() => setDeletingId(null)}
        onConfirm={handleDelete}
        title="Delete Book"
        message="Are you sure you want to delete this book? This will be rejected if active or historical loans or reservations reference it."
        confirmText="Delete Book"
        isLoading={isDeleting}
      />
    </div>
  );
}
