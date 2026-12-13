import Icon from './Icon';
import { SLOT_LABELS, formatShortDate } from '../utils/format';

export default function ReadingsTable({ readings, onEdit, onDelete }) {
  return (
    <div className="table-wrap">
      <table className="readings-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Time slot</th>
            <th>Glucose</th>
            <th className="actions-heading">Actions</th>
          </tr>
        </thead>
        <tbody>
          {readings.map((reading) => (
            <tr key={reading.id}>
              <td data-label="Date">{formatShortDate(reading.date)}</td>
              <td data-label="Time slot">
                <span className="slot-cell">
                  <span className="slot-dot" />
                  {SLOT_LABELS[reading.slot] || reading.slot}
                </span>
              </td>
              <td data-label="Glucose">
                <span className="value-pill">
                  {reading.value}
                  <small>mg/dl</small>
                </span>
              </td>
              <td data-label="Actions">
                <div className="row-actions">
                  <button
                    className="icon-button"
                    type="button"
                    onClick={() => onEdit(reading)}
                    aria-label={`Edit reading from ${formatShortDate(reading.date)}`}
                    title="Edit reading"
                  >
                    <Icon name="edit" size={17} />
                  </button>
                  <button
                    className="icon-button danger"
                    type="button"
                    onClick={() => onDelete(reading)}
                    aria-label={`Delete reading from ${formatShortDate(reading.date)}`}
                    title="Delete reading"
                  >
                    <Icon name="trash" size={17} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
