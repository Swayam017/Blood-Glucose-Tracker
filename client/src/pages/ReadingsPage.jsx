import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import ErrorBanner from '../components/ErrorBanner';
import Icon from '../components/Icon';
import LoadingState from '../components/LoadingState';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import ReadingForm from '../components/ReadingForm';
import ReadingsTable from '../components/ReadingsTable';
import { getErrorMessage } from '../services/api';
import { deleteReading as removeReading, getReadingsPage } from '../services/readingsService';
import { SLOT_LABELS, formatLongDate } from '../utils/format';

const PAGE_SIZE = 8;

export default function ReadingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    getReadingsPage({ page, limit: PAGE_SIZE })
      .then((data) => {
        if (!active) return;
        setReadings(data.readings);
        setPagination(data.pagination);
      })
      .catch((requestError) => {
        if (active) {
          setError(getErrorMessage(requestError, 'Unable to load your readings.'));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, reloadKey]);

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

    // New readings are sorted by date, so the newest entry belongs on page 1.
    if (!wasEditing) setPage(1);
    setReloadKey((key) => key + 1);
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
      setDeleteTarget(null);
      setNotice('Reading deleted successfully.');

      if (readings.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        setReloadKey((key) => key + 1);
      }
    } catch (requestError) {
      setDeleteError(getErrorMessage(requestError, 'Unable to delete this reading.'));
    } finally {
      setDeleting(false);
    }
  }

  const totalReadings = pagination?.total ?? readings.length;

  return (
    <div className="page">
      <PageHeader
        title="Your readings"
        subtitle={
          loading
            ? 'Loading your readings...'
            : `${totalReadings} reading${totalReadings === 1 ? '' : 's'} recorded`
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

      {error && (
        <ErrorBanner message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      )}

      {loading ? (
        <LoadingState label="Loading your readings..." />
      ) : readings.length === 0 ? (
        <div className="card">
          <EmptyState
            icon="drop"
            title={totalReadings === 0 ? 'Your log is ready when you are' : 'Nothing on this page'}
            message={
              totalReadings === 0
                ? 'Add your first glucose reading. You can record up to four readings per day.'
                : 'Go back to the previous page to see your readings.'
            }
            action={
              totalReadings === 0 ? (
                <button className="btn btn-primary" type="button" onClick={openNewForm}>
                  <Icon name="plus" size={18} />
                  Add reading
                </button>
              ) : (
                <button
                  className="btn btn-secondary"
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  Previous page
                </button>
              )
            }
          />
        </div>
      ) : (
        <>
          <section className="card table-card">
            <ReadingsTable readings={readings} onEdit={openEditForm} onDelete={askToDelete} />
          </section>

          {pagination && (
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              hasPreviousPage={pagination.hasPreviousPage}
              hasNextPage={pagination.hasNextPage}
              disabled={loading}
              onPrevious={() => setPage((current) => Math.max(1, current - 1))}
              onNext={() => setPage((current) => current + 1)}
            />
          )}
        </>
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
