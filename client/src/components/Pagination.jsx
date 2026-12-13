import Icon from './Icon';

export default function Pagination({
  page,
  totalPages,
  total,
  hasPreviousPage,
  hasNextPage,
  onPrevious,
  onNext,
  disabled = false,
}) {
  if (!total) return null;

  return (
    <nav className="pagination-bar" aria-label="Readings pagination">
      <p className="pagination-summary">
        <strong>{total}</strong> {total === 1 ? 'reading' : 'readings'} · page{' '}
        <strong>{page}</strong> of <strong>{totalPages}</strong>
      </p>

      <div className="pagination-actions">
        <button
          className="btn btn-secondary btn-small"
          type="button"
          onClick={onPrevious}
          disabled={disabled || !hasPreviousPage}
        >
          <Icon name="arrowLeft" size={16} />
          Previous
        </button>
        <span className="pagination-page" aria-live="polite">
          {page} / {totalPages}
        </span>
        <button
          className="btn btn-secondary btn-small"
          type="button"
          onClick={onNext}
          disabled={disabled || !hasNextPage}
        >
          Next
          <Icon name="arrowRight" size={16} />
        </button>
      </div>
    </nav>
  );
}
