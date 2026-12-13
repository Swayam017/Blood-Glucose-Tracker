import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ErrorBanner from '../components/ErrorBanner';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icon';
import LoadingState from '../components/LoadingState';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';
import { getReadings } from '../services/readingsService';
import { getDailyReport } from '../services/reportsService';
import {
  SLOT_OPTIONS,
  SLOT_LABELS,
  formatAverage,
  formatShortDate,
  formatValue,
  greeting,
  todayISO,
} from '../utils/format';

export default function DashboardPage() {
  const { user } = useAuth();
  const today = todayISO();
  const [dailyReport, setDailyReport] = useState(null);
  const [recentReadings, setRecentReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [report, readings] = await Promise.all([
        getDailyReport(today),
        getReadings({ limit: 5 }),
      ]);
      setDailyReport(report);
      setRecentReadings(readings);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to load your dashboard.'));
    } finally {
      setLoading(false);
    }
  }, [today]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const firstName = user?.name?.split(' ')[0] || 'there';
  const summary = dailyReport?.summary;
  const readingsToday = summary?.total ?? 0;
  const filledSlots = new Set((dailyReport?.readings || []).map((reading) => reading.slot));
  const progress = Math.min((readingsToday / 4) * 100, 100);

  return (
    <div className="page">
      <PageHeader
        title={`${greeting()}, ${firstName}`}
        subtitle="Here is a calm overview of your glucose readings for today."
        action={
          <Link className="btn btn-primary" to="/readings?new=1">
            <Icon name="plus" size={18} />
            Add reading
          </Link>
        }
      />

      {error && <ErrorBanner message={error} onRetry={loadDashboard} />}

      {loading ? (
        <LoadingState label="Loading your dashboard..." />
      ) : (
        <>
          <section className="stat-grid" aria-label="Today's glucose summary">
            <StatCard
              label="Today's readings"
              value={`${readingsToday} / 4`}
              icon="calendar"
              tone="lavender"
              hint={readingsToday === 4 ? 'All slots logged' : `${4 - readingsToday} slot${4 - readingsToday === 1 ? '' : 's'} left`}
            />
            <StatCard
              label="Highest today"
              value={summary ? formatValue(summary.highest) : '—'}
              unit={summary?.highest != null ? 'mg/dl' : ''}
              icon="trend"
              tone="rose"
            />
            <StatCard
              label="Lowest today"
              value={summary ? formatValue(summary.lowest) : '—'}
              unit={summary?.lowest != null ? 'mg/dl' : ''}
              icon="drop"
              tone="mint"
            />
            <StatCard
              label="Average today"
              value={summary ? formatAverage(summary.average) : '—'}
              unit={summary?.average != null ? 'mg/dl' : ''}
              icon="chart"
              tone="purple"
            />
          </section>

          <div className="dashboard-grid">
            <section className="card progress-card">
              <div className="card-heading">
                <div>
                  <h2>Your day</h2>
                  <p>{formatShortDate(today)}</p>
                </div>
                <span className="day-count">{readingsToday}/4</span>
              </div>

              <div className="progress-track" aria-hidden="true">
                <span className="progress-fill" style={{ width: `${progress}%` }} />
              </div>

              <div className="slot-checklist">
                {SLOT_OPTIONS.map((slot) => {
                  const filled = filledSlots.has(slot.value);
                  return (
                    <div className={`slot-check ${filled ? 'filled' : ''}`} key={slot.value}>
                      <span className="slot-check-icon">
                        {filled ? <Icon name="check" size={14} /> : null}
                      </span>
                      <span>{slot.label}</span>
                      <small>{filled ? 'Logged' : 'Not yet'}</small>
                    </div>
                  );
                })}
              </div>

              <div className="progress-footer">
                <p>
                  {readingsToday === 4
                    ? 'You have completed all four readings for today.'
                    : 'You can log up to four readings each day.'}
                </p>
                <Link className="text-link" to="/readings?new=1">
                  {readingsToday === 4 ? 'Review readings' : 'Complete today’s log'}
                  <Icon name="arrowRight" size={16} />
                </Link>
              </div>
            </section>

            <section className="card recent-card">
              <div className="card-heading">
                <div>
                  <h2>Recent readings</h2>
                  <p>Your latest entries</p>
                </div>
                <Link className="text-link" to="/readings">
                  View all
                  <Icon name="arrowRight" size={16} />
                </Link>
              </div>

              {recentReadings.length === 0 ? (
                <EmptyState
                  title="No readings yet"
                  message="Add your first glucose reading to see it here."
                  action={
                    <Link className="btn btn-primary btn-small" to="/readings?new=1">
                      Add reading
                    </Link>
                  }
                />
              ) : (
                <div className="recent-list">
                  {recentReadings.map((reading) => (
                    <div className="recent-item" key={reading.id}>
                      <span className="recent-icon">
                        <Icon name="drop" size={17} />
                      </span>
                      <span className="recent-copy">
                        <strong>{SLOT_LABELS[reading.slot] || reading.slot}</strong>
                        <small>{formatShortDate(reading.date)}</small>
                      </span>
                      <span className="value-pill">
                        {reading.value}
                        <small>mg/dl</small>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
