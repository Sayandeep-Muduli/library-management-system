import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Eye, Building2, BookOpen } from 'lucide-react';
import { publishersApi } from '../api/publishers';
import DataTable from '../components/common/DataTable';
import SearchInput from '../components/common/SearchInput';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';

export default function Publishers() {
  const [publishers, setPublishers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  // Add / Edit Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPublisher, setEditingPublisher] = useState(null);
  const [formData, setFormData] = useState({
    PublisherName: '',
    Address: '',
    Phone: '',
    Email: '',
  });
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // View Details Modal
  const [viewPublisher, setViewPublisher] = useState(null);

  // Delete
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchPublishers = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await publishersApi.list(search ? { search } : undefined);
      setPublishers(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchPublishers, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const handleOpenAdd = () => {
    setEditingPublisher(null);
    setFormData({ PublisherName: '', Address: '', Phone: '', Email: '' });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (pub) => {
    setEditingPublisher(pub);
    setFormData({
      PublisherName: pub.PublisherName || '',
      Address: pub.Address || '',
      Phone: pub.Phone || '',
      Email: pub.Email || '',
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenView = async (id) => {
    try {
      const data = await publishersApi.get(id);
      setViewPublisher(data);
    } catch (err) {
      alert(err.message || 'Failed to load publisher details');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.PublisherName.trim()) {
      setFormError('Publisher name is required');
      return;
    }
    try {
      setSubmitting(true);
      setFormError(null);
      if (editingPublisher) {
        await publishersApi.update(editingPublisher.PublisherID, formData);
      } else {
        await publishersApi.create(formData);
      }
      setIsModalOpen(false);
      fetchPublishers();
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
      await publishersApi.delete(deletingId);
      setDeletingId(null);
      fetchPublishers();
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete publisher');
    } finally {
      setIsDeleting(false);
    }
  };

  const columns = [
    {
      header: 'Publisher Name',
      key: 'PublisherName',
      render: (pub) => (
        <div>
          <strong style={{ cursor: 'pointer', color: 'var(--color-accent)' }} onClick={() => handleOpenView(pub.PublisherID)}>
            {pub.PublisherName}
          </strong>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            Publisher ID: #{pub.PublisherID}
          </div>
        </div>
      ),
    },
    {
      header: 'Address',
      key: 'Address',
      render: (pub) => pub.Address || '—',
    },
    {
      header: 'Contact',
      key: 'contact',
      render: (pub) => (
        <div style={{ fontSize: '0.8125rem' }}>
          <div>{pub.Email || '—'}</div>
          <div style={{ color: 'var(--color-text-muted)' }}>{pub.Phone || '—'}</div>
        </div>
      ),
    },
    {
      header: 'Published Books',
      key: 'book_count',
      render: (pub) => (
        <span className="status-badge active" style={{ fontSize: '0.75rem' }}>
          {pub.book_count || 0} title(s)
        </span>
      ),
    },
    {
      header: 'Actions',
      key: 'actions',
      align: 'right',
      render: (pub) => (
        <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn-icon"
            onClick={() => handleOpenView(pub.PublisherID)}
            title="View Details"
          >
            <Eye size={16} />
          </button>
          <button
            type="button"
            className="btn-icon"
            onClick={() => handleOpenEdit(pub)}
            title="Edit Publisher"
          >
            <Edit2 size={16} />
          </button>
          <button
            type="button"
            className="btn-icon"
            style={{ color: 'var(--color-danger)' }}
            onClick={() => {
              setDeletingId(pub.PublisherID);
              setDeleteError(null);
            }}
            title="Delete Publisher"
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
          <h1>Publishers Management</h1>
          <p>Maintain publishing house profiles and catalogue distribution.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={handleOpenAdd}>
            <Plus size={16} /> Add Publisher
          </button>
        </div>
      </div>

      {deleteError && <div className="alert alert-danger">{deleteError}</div>}

      <div className="toolbar">
        <div className="toolbar-left">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search publishers by name or email..."
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={publishers}
        keyField="PublisherID"
        isLoading={loading}
        error={error}
        onRetry={fetchPublishers}
        emptyTitle="No publishers found"
      />

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingPublisher ? 'Edit Publisher' : 'Add New Publisher'}
      >
        <form onSubmit={handleSubmit}>
          {formError && <div className="alert alert-danger">{formError}</div>}

          <div className="form-group">
            <label className="form-label">
              Publisher Name <span className="required">*</span>
            </label>
            <input
              type="text"
              className="form-control"
              required
              value={formData.PublisherName}
              onChange={(e) => setFormData({ ...formData, PublisherName: e.target.value })}
              placeholder="e.g. Addison-Wesley Professional"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Email</label>
            <input
              type="email"
              className="form-control"
              value={formData.Email}
              onChange={(e) => setFormData({ ...formData, Email: e.target.value })}
              placeholder="contact@publisher.com"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Phone</label>
            <input
              type="text"
              className="form-control"
              value={formData.Phone}
              onChange={(e) => setFormData({ ...formData, Phone: e.target.value })}
              placeholder="+1-800-555-0199"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Address</label>
            <textarea
              className="form-control"
              value={formData.Address}
              onChange={(e) => setFormData({ ...formData, Address: e.target.value })}
              placeholder="Full mailing address"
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
              {submitting ? 'Saving...' : editingPublisher ? 'Save Changes' : 'Create Publisher'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Modal */}
      <Modal
        isOpen={!!viewPublisher}
        onClose={() => setViewPublisher(null)}
        title={viewPublisher ? `Publisher: ${viewPublisher.PublisherName}` : 'Publisher Details'}
      >
        {viewPublisher && (
          <div>
            <div style={{ marginBottom: '1rem', background: '#f8fafc', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
              <div style={{ marginBottom: '0.5rem' }}>
                <span className="detail-label">Address</span>
                <div style={{ fontWeight: 500 }}>{viewPublisher.Address || '—'}</div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <span className="detail-label">Phone</span>
                  <div>{viewPublisher.Phone || '—'}</div>
                </div>
                <div>
                  <span className="detail-label">Email</span>
                  <div>{viewPublisher.Email || '—'}</div>
                </div>
              </div>
            </div>

            <h3 style={{ fontSize: '0.9375rem', fontWeight: 600, marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <BookOpen size={16} /> Publications ({viewPublisher.books?.length || 0})
            </h3>

            {(!viewPublisher.books || viewPublisher.books.length === 0) ? (
              <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
                No books currently registered for this publisher.
              </p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0 }}>
                {viewPublisher.books.map((b) => (
                  <li
                    key={b.BookID}
                    style={{
                      padding: '0.5rem 0',
                      borderBottom: '1px solid var(--color-border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.875rem',
                    }}
                  >
                    <span>{b.Title}</span>
                    <span style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>
                      {b.PublicationYear || 'N/A'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deletingId}
        onClose={() => setDeletingId(null)}
        onConfirm={handleDelete}
        title="Delete Publisher"
        message="Are you sure you want to delete this publisher? This will be rejected if the publisher is linked to books."
        confirmText="Delete Publisher"
        isLoading={isDeleting}
      />
    </div>
  );
}
