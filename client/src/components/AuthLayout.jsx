import Logo from './Logo';
import Icon from './Icon';

export default function AuthLayout({ children }) {
  return (
    <div className="auth-page">
      <div className="auth-shell">
        <aside className="auth-art">
          <Logo />
          <div className="auth-art-copy">
            <span className="eyebrow">
              <Icon name="heart" size={16} />
              Gentle daily tracking
            </span>
            <h1>Small readings.<br />Clearer decisions.</h1>
            <p>
              Keep your four daily glucose readings in one calm, simple place and
              see the patterns that matter.
            </p>
            <ul className="auth-features">
              <li>
                <Icon name="check" size={16} />
                Log up to four readings a day
              </li>
              <li>
                <Icon name="check" size={16} />
                Daily, monthly and previous-month reports
              </li>
              <li>
                <Icon name="check" size={16} />
                Private to your account
              </li>
            </ul>
          </div>
          <p className="auth-art-footnote">
            <Icon name="shield" size={16} />
            Your readings are visible only to you.
          </p>
        </aside>
        <main className="auth-panel">
          <div className="auth-mobile-brand">
            <Logo />
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
