import { Link } from 'react-router-dom';
import Icon from './Icon';

export default function Logo({ to = '/', compact = false }) {
  return (
    <Link className="brand" to={to} aria-label="Sweety home">
      <span className="brand-mark">
        <Icon name="drop" size={22} filled />
      </span>
      {!compact && (
        <span className="brand-text">
          <strong>Sweety</strong>
          <small>Glucose tracker</small>
        </span>
      )}
    </Link>
  );
}
