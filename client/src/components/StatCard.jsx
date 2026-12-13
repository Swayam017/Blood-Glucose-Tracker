import Icon from './Icon';

export default function StatCard({ label, value, unit, icon, tone = 'purple', hint }) {
  return (
    <article className={`stat-card stat-${tone}`}>
      <span className="stat-icon">
        <Icon name={icon} size={20} />
      </span>
      <div className="stat-copy">
        <p className="stat-label">{label}</p>
        <p className="stat-value">
          {value}
          {unit && <span className="stat-unit">{unit}</span>}
        </p>
        {hint && <p className="stat-hint">{hint}</p>}
      </div>
    </article>
  );
}
