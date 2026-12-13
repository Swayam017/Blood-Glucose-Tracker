import StatCard from './StatCard';
import EmptyState from './EmptyState';
import { SLOT_LABELS, formatAverage, formatRange, formatValue } from '../utils/format';

export default function ReportSection({
  title,
  badge,
  report,
  showReadings = false,
  emptyMessage = 'No readings in this period yet.',
}) {
  const summary = report?.summary;
  const isEmpty = summary ? summary.total === 0 : false;

  return (
    <section className="report-section">
      <div className="section-heading">
        <div>
          <span className="section-badge">{badge}</span>
          <h2>{title}</h2>
          <p>{report ? formatRange(report.range.start, report.range.end) : '—'}</p>
        </div>
        {summary && (
          <span className="reading-count">
            {summary.total} {summary.total === 1 ? 'reading' : 'readings'}
          </span>
        )}
      </div>

      <div className="report-stats">
        <StatCard
          label="Highest"
          value={summary ? formatValue(summary.highest) : '—'}
          unit={summary?.highest != null ? 'mg/dl' : ''}
          icon="trend"
          tone="rose"
        />
        <StatCard
          label="Lowest"
          value={summary ? formatValue(summary.lowest) : '—'}
          unit={summary?.lowest != null ? 'mg/dl' : ''}
          icon="drop"
          tone="mint"
        />
        <StatCard
          label="Average"
          value={summary ? formatAverage(summary.average) : '—'}
          unit={summary?.average != null ? 'mg/dl' : ''}
          icon="chart"
          tone="purple"
        />
        <StatCard
          label="Total readings"
          value={summary ? summary.total : '—'}
          icon="calendar"
          tone="lavender"
        />
      </div>

      {isEmpty && <EmptyState icon="calendar" title="Nothing to report yet" message={emptyMessage} />}

      {showReadings && report && report.readings.length > 0 && (
        <div className="report-readings">
          <h3>Readings on this day</h3>
          <div className="report-reading-list">
            {report.readings.map((reading) => (
              <div className="report-reading-row" key={reading.id}>
                <span className="slot-dot" />
                <span className="report-slot">{SLOT_LABELS[reading.slot]}</span>
                <span className="value-pill">
                  {reading.value}
                  <small>mg/dl</small>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
