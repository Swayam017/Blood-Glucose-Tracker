import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';

export default function NotFoundPage() {
  const { user } = useAuth();

  return (
    <div className="not-found">
      <Logo />
      <div className="not-found-copy">
        <span className="eyebrow">404</span>
        <h1>This page has wandered off.</h1>
        <p>The page you are looking for does not exist.</p>
        <Link className="btn btn-primary" to={user ? '/' : '/login'}>
          {user ? 'Back to dashboard' : 'Back to login'}
        </Link>
      </div>
    </div>
  );
}
