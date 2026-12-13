import { useEffect, useState } from 'react';
import ErrorBanner from '../components/ErrorBanner';
import Icon from '../components/Icon';
import LoadingState from '../components/LoadingState';
import MonthlyChart from '../components/MonthlyChart';
import PageHeader from '../components/PageHeader';
import ReportSection from '../components/ReportSection';
import { getErrorMessage } from '../services/api';
import {
  getDailyReport,
  getMonthToDateReport,
  getPreviousMonthReport,
} from '../services/reportsService';
import { todayISO } from '../utils/format';

export default function ReportsPage() {
  const today = todayISO();
  const [selectedDate, setSelectedDate] = useState(today);
  const [reports, setReports] = useState({
    daily: null,
    monthToDate: null,
    previousMonth: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!selectedDate) {
      setLoading(false);
      return undefined;
    }

    let active = true;
    setLoading(true);
    setError('');

    Promise.all([
      getDailyReport(selectedDate),
      getMonthToDateReport(selectedDate),
      getPreviousMonthReport(selectedDate),
    ])
      .then(([daily, monthToDate, previousMonth]) => {
        if (active) {
          setReports({ daily, monthToDate, previousMonth });
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(getErrorMessage(requestError, 'Unable to build your reports.'));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedDate, reloadKey]);

  return (
    <div className="page">
      <PageHeader
        title="Reports"
        subtitle="See how your readings are trending across a day, this month and last month."
      />

      <section className="card report-controls">
        <label htmlFor="report-date">
          <span>
            <Icon name="calendar" size={18} />
            Choose a date
          </span>
          <input
            id="report-date"
            type="date"
            value={selectedDate}
            max={today}
            required
            onChange={(event) => {
              if (event.target.value) setSelectedDate(event.target.value);
            }}
          />
        </label>
        <div className="report-controls-copy">
          <p>
            The daily report uses this date. Month-to-date runs from the 1st to this
            date, and the previous-month report always covers the full calendar month
            before it.
          </p>
          {selectedDate !== today && (
            <button className="btn btn-ghost btn-small" type="button" onClick={() => setSelectedDate(today)}>
              Jump to today
            </button>
          )}
        </div>
      </section>

      {error && (
        <ErrorBanner message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      )}

      {loading ? (
        <LoadingState label="Building your reports..." />
      ) : (
        <div className="reports-stack">
          <ReportSection
            title="Daily report"
            badge="One day"
            report={reports.daily}
            showReadings
            emptyMessage="There are no readings on this day. Try another date or add a reading first."
          />

          <section className="card chart-section-card">
            <div className="section-heading">
              <div>
                <span className="section-badge">Trends</span>
                <h2>Monthly reading chart</h2>
                <p>Blood glucose values across the selected month</p>
              </div>
            </div>
            <MonthlyChart readings={reports.monthToDate?.readings || []} />
          </section>

          <div className="report-split">
            <ReportSection
              title="Month-to-date"
              badge="This month"
              report={reports.monthToDate}
              emptyMessage="No readings have been recorded between the 1st and the selected date."
            />
            <ReportSection
              title="Previous month"
              badge="Full month"
              report={reports.previousMonth}
              emptyMessage="There are no readings in the previous calendar month."
            />
          </div>
        </div>
      )}
    </div>
  );
}
