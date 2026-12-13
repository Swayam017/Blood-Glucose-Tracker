import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ErrorBanner from '../components/ErrorBanner';
import Icon from '../components/Icon';
import LoadingState from '../components/LoadingState';
import MonthlyChart from '../components/MonthlyChart';
import PageHeader from '../components/PageHeader';
import ReportSection from '../components/ReportSection';
import { getErrorMessage } from '../services/api';
import { getPatientReports } from '../services/doctorService';
import { formatShortDate, todayISO } from '../utils/format';

export default function DoctorPatientPage() {
  const { patientId } = useParams();
  const today = todayISO();
  const [selectedDate, setSelectedDate] = useState(today);
  const [patient, setPatient] = useState(null);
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

    getPatientReports(patientId, selectedDate)
      .then(({ daily, monthToDate, previousMonth }) => {
        if (!active) return;
        setPatient(daily.patient || monthToDate.patient || previousMonth.patient || null);
        setReports({ daily, monthToDate, previousMonth });
      })
      .catch((requestError) => {
        if (active) {
          setError(
            getErrorMessage(
              requestError,
              'Unable to load reports for this patient.'
            )
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [patientId, selectedDate, reloadKey]);

  return (
    <div className="page">
      <div className="breadcrumb-row">
        <Link className="text-link" to="/doctor">
          <Icon name="arrowLeft" size={16} />
          Back to assigned patients
        </Link>
      </div>

      <PageHeader
        title={patient ? patient.name : 'Patient reports'}
        subtitle={
          patient
            ? `${patient.email} · Registered ${formatShortDate(patient.created_at?.slice(0, 10))}`
            : 'Read-only glucose reports for your assigned patient.'
        }
      />

      <section className="card report-controls">
        <label htmlFor="doctor-report-date">
          <span>
            <Icon name="calendar" size={18} />
            Choose a date
          </span>
          <input
            id="doctor-report-date"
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
            Viewing read-only daily, month-to-date, and previous-month reports for this
            assigned patient.
          </p>
          {selectedDate !== today && (
            <button
              className="btn btn-ghost btn-small"
              type="button"
              onClick={() => setSelectedDate(today)}
            >
              Jump to today
            </button>
          )}
        </div>
      </section>

      {error && (
        <ErrorBanner
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      )}

      {loading ? (
        <LoadingState label="Loading patient reports..." />
      ) : error ? null : (
        <div className="reports-stack">
          <ReportSection
            title="Daily report"
            badge="One day"
            report={reports.daily}
            showReadings
            emptyMessage="No readings recorded on this day."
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
              emptyMessage="No readings recorded between the 1st and the selected date."
            />
            <ReportSection
              title="Previous month"
              badge="Full month"
              report={reports.previousMonth}
              emptyMessage="No readings recorded in the previous calendar month."
            />
          </div>
        </div>
      )}
    </div>
  );
}
