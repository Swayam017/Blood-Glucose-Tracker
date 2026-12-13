import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import ErrorBanner from '../components/ErrorBanner';
import Icon from '../components/Icon';
import LoadingState from '../components/LoadingState';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import ReadingForm from '../components/ReadingForm';
import ReadingsTable from '../components/ReadingsTable';
import { getErrorMessage } from '../services/api';
import { deleteReading as removeReading, getReadings } from '../services/readingsService';
import { SLOT_LABELS, formatLongDate } from '../utils/format';

export default function ReadingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const loadReadings = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      setReadings(await getReadings());
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to load your readings.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReadings();
  }, [loadReadings]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditingReading(null);
      setFormOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  function openNewForm() {
    setEditingReading(null);
    setFormOpen(true);
    setNotice('');
  }

  function openEditForm(reading) {
    setEditingReading(reading);
    setFormOpen(true);
    setNotice('');
  }

  function closeForm() {
    setFormOpen(false);
    setEditingReading(null);
  }

  function handleSaved(_savedReading, wasEditing) {
    closeForm();
    setNotice(wasEditing ? 'Reading updated successfully.' : 'Reading added successfully.');
    loadReadings();
  }

  function askToDelete(reading) {
    setDeleteError('');
    setDeleteTarget(reading);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;

    setDeleting(true);
    setDeleteError('');

    try {
      await removeReading(deleteTarget.id);
      setReadings((previous) => previous.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      setNotice('Reading deleted successfully.');
    } catch (requestError) {
      setDeleteError(getErrorMessage(requestError, 'Unable to delete this reading.'));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="page">
      <PageHeader
        title="Your readings"
        subtitle={
          loading
            ? 'Loading your readings...'
            : `${readings.length} reading${readings.length === 1 ? '' : 's'} recorded`
        }
        action={
          <button className="btn btn-primary" type="button" onClick={openNewForm}>
            <Icon name="plus" size={18} />
            Add reading
          </button>
        }
      />

      {notice && (
        <div className="success-banner" role="status">
          <Icon name="check" size={18} />
          <span>{notice}</span>
          <button className="banner-close" type="button" onClick={() => setNotice('')} aria-label="Dismiss message">
            <Icon name="close" size={16} />
          </button>
        </div>
      )}

      {error && <ErrorBanner message={error} onRetry={loadReadings} />}

      {loading ? (
        <LoadingState label="Loading your readings..." />
      ) : readings.length === 0 ? (
        <div className="card">
          <EmptyState
            icon="drop"
            title="Your log is ready when you are"
            message="Add your first glucose reading. You can record up to four readings per day."
            action={
              <button className="btn btn-primary" type="button" onClick={openNewForm}>
                <Icon name="plus" size={18} />
                Add reading
              </button>
            }
          />
        </div>
      ) : (
        <section className="card table-card">
          <ReadingsTable readings={readings} onEdit={openEditForm} onDelete={askToDelete} />
        </section>
      )}

      {formOpen && (
        <Modal
          title={editingReading ? 'Edit reading' : 'Add a reading'}
          subtitle="Record a whole glucose value for one of the four daily slots."
          onClose={closeForm}
          wide
        >
          <ReadingForm
            reading={editingReading}
            readings={readings}
            onSaved={handleSaved}
            onCancel={closeForm}
          />
        </Modal>
      )}

      {deleteTarget && (
        <Modal
          title="Delete this reading?"
          subtitle="This action cannot be undone."
          onClose={() => setDeleteTarget(null)}
        >
          <p className="confirm-copy">
            You are about to delete the <strong>{SLOT_LABELS[deleteTarget.slot]}</strong>{' '}
            reading of <strong>{deleteTarget.value} mg/dl</strong> from{' '}
            <strong>{formatLongDate(deleteTarget.date)}</strong>.
          </p>

          {deleteError && (
            <div className="form-alert" role="alert">
              <Icon name="alert" size={18} />
              <span>{deleteError}</span>
            </div>
          )}

          <div className="form-actions">
            <button
              className="btn btn-secondary"
              type="button"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Cancel
            </button>
            <button className="btn btn-danger" type="button" onClick={confirmDelete} disabled={deleting}>
              {deleting ? 'Deleting...' : 'Delete reading'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
