import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';
import Logo from './Logo';

const patientNavigation = [
  { to: '/', label: 'Dashboard', icon: 'dashboard', end: true },
  { to: '/readings', label: 'Readings', icon: 'readings' },
  { to: '/reports', label: 'Reports', icon: 'reports' },
];

const doctorNavigation = [
  { to: '/doctor', label: 'Assigned patients', icon: 'user', end: true },
];

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const isDoctor = user?.role === 'doctor';
  const navigation = isDoctor ? doctorNavigation : patientNavigation;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-top">
          <Logo to={isDoctor ? '/doctor' : '/'} />
          <button
            className="icon-button mobile-logout"
            type="button"
            onClick={logout}
            aria-label="Log out"
          >
            <Icon name="logout" size={19} />
          </button>
        </div>

        <nav className="main-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-card">
            <span className="avatar">{initials(user?.name)}</span>
            <span className="user-copy">
              <strong>{user?.name}</strong>
              <small>{isDoctor ? 'Doctor' : user?.email}</small>
            </span>
          </div>
          <button className="btn btn-ghost btn-full" type="button" onClick={logout}>
            <Icon name="logout" size={17} />
            Log out
          </button>
        </div>
      </aside>

      <main className="main-content">
        <div className="content-inner">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
