import Icon from './Icon';

export default function ErrorBanner({ message, onRetry }) {
  return (
    <div className="error-banner" role="alert">
      <Icon name="alert" size={20} />
      <p>{message}</p>
      {onRetry && (
        <button className="btn btn-ghost btn-small" type="button" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
