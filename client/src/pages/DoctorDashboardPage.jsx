import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import ErrorBanner from '../components/ErrorBanner';
import Icon from '../components/Icon';
import LoadingState from '../components/LoadingState';
import PageHeader from '../components/PageHeader';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';
import { getPatients } from '../services/doctorService';
import { formatShortDate } from '../utils/format';

export default function DoctorDashboardPage() {
  const { user } = useAuth();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    getPatients()
      .then((data) => {
        if (active) setPatients(data);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            getErrorMessage(
              requestError,
              'Unable to load your assigned patients.'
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
  }, [reloadKey]);

  const firstName = user?.name?.split(' ')[0] || 'Doctor';

  return (
    <div className="page">
      <PageHeader
        title={`Welcome, ${firstName}`}
        subtitle="Here are the patients assigned to your care."
      />

      {error && (
        <ErrorBanner
          message={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      )}

      {loading ? (
        <LoadingState label="Loading assigned patients..." />
      ) : patients.length === 0 ? (
        <div className="card">
          <EmptyState
            icon="user"
            title="No patients assigned yet"
            message="When patients are assigned to your care, their names and glucose logs will appear here."
          />
        </div>
      ) : (
        <section className="card table-card">
          <div className="table-wrap">
            <table className="readings-table">
              <thead>
                <tr>
                  <th>Patient name</th>
                  <th>Email address</th>
                  <th>Registered</th>
                  <th className="actions-heading">Reports</th>
                </tr>
              </thead>
              <tbody>
                {patients.map((patient) => (
                  <tr key={patient.id}>
                    <td data-label="Patient name">
                      <div className="slot-cell">
                        <span className="slot-dot" />
                        <strong>{patient.name}</strong>
                      </div>
                    </td>
                    <td data-label="Email address">{patient.email}</td>
                    <td data-label="Registered">
                      {formatShortDate(patient.created_at?.slice(0, 10))}
                    </td>
                    <td data-label="Reports">
                      <div className="row-actions">
                        <Link
                          className="btn btn-primary btn-small"
                          to={`/doctor/patients/${patient.id}`}
                        >
                          View reports
                          <Icon name="arrowRight" size={15} />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
