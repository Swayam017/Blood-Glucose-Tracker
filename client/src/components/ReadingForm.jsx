import { useState } from 'react';
import Icon from './Icon';
import { createReading, updateReading } from '../services/readingsService';
import { getErrorMessage } from '../services/api';
import {
  SLOT_OPTIONS,
  duplicateSlotMessage,
  todayISO,
} from '../utils/format';

export default function ReadingForm({
  reading = null,
  readings = [],
  onSaved,
  onCancel,
}) {
  const isEditing = Boolean(reading);
  const today = todayISO();
  const [form, setForm] = useState(() => {
    const initialDate = reading?.date || today;
    const usedForDate = new Set(
      readings
        .filter((item) => item.date === initialDate && item.id !== reading?.id)
        .map((item) => item.slot)
    );
    const firstAvailable =
      SLOT_OPTIONS.find((option) => !usedForDate.has(option.value))?.value || 'morning';

    return {
      date: initialDate,
      slot: reading?.slot || firstAvailable,
      value: reading?.value != null ? String(reading.value) : '',
    };
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const otherReadingsOnDate = readings.filter(
    (item) => item.date === form.date && item.id !== reading?.id
  );
  const usedSlots = new Set(otherReadingsOnDate.map((item) => item.slot));

  function updateField(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: '' }));
    setServerError('');
  }

  function updateDate(date) {
    const usedForDate = new Set(
      readings
        .filter((item) => item.date === date && item.id !== reading?.id)
        .map((item) => item.slot)
    );
    const firstAvailable = SLOT_OPTIONS.find((option) => !usedForDate.has(option.value));

    setForm((previous) => ({
      ...previous,
      date,
      slot: usedForDate.has(previous.slot) && firstAvailable ? firstAvailable.value : previous.slot,
    }));
    setErrors((previous) => ({ ...previous, date: '', slot: '' }));
    setServerError('');
  }

  function validate() {
    const nextErrors = {};

    if (!form.date) {
      nextErrors.date = 'Please select a date.';
    } else if (form.date > today) {
      nextErrors.date = 'Date cannot be in the future.';
    }

    if (!form.slot) {
      nextErrors.slot = 'Please select a reading slot.';
    } else if (otherReadingsOnDate.length >= 4) {
      nextErrors.slot = 'You can add only 4 readings per day.';
    } else if (usedSlots.has(form.slot)) {
      nextErrors.slot = duplicateSlotMessage(form.slot);
    }

    const trimmedValue = form.value.trim();

    if (trimmedValue === '') {
      nextErrors.value = 'Please enter a glucose value.';
    } else if (!/^\d+$/.test(trimmedValue)) {
      nextErrors.value = 'Value must be between 40 and 600 mg/dl.';
    } else {
      const numericValue = Number(trimmedValue);

      if (!Number.isInteger(numericValue) || numericValue < 40 || numericValue > 600) {
        nextErrors.value = 'Value must be between 40 and 600 mg/dl.';
      }
    }

    return nextErrors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validate();

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    setServerError('');

    try {
      const payload = {
        date: form.date,
        slot: form.slot,
        value: Number(form.value),
      };
      const saved = isEditing
        ? await updateReading(reading.id, payload)
        : await createReading(payload);

      onSaved(saved, isEditing);
    } catch (requestError) {
      setServerError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="reading-form" onSubmit={handleSubmit} noValidate>
      {serverError && (
        <div className="form-alert" role="alert">
          <Icon name="alert" size={18} />
          <span>{serverError}</span>
        </div>
      )}

      <div className="form-grid">
        <div className="form-field">
          <label htmlFor="reading-date">Date</label>
          <input
            id="reading-date"
            type="date"
            value={form.date}
            max={today}
            onChange={(event) => updateDate(event.target.value)}
            aria-invalid={Boolean(errors.date)}
          />
          {errors.date && <p className="field-error">{errors.date}</p>}
        </div>

        <div className="form-field">
          <label htmlFor="reading-slot">Time slot</label>
          <select
            id="reading-slot"
            value={form.slot}
            onChange={(event) => updateField('slot', event.target.value)}
            aria-invalid={Boolean(errors.slot)}
          >
            {SLOT_OPTIONS.map((option) => (
              <option
                key={option.value}
                value={option.value}
                disabled={usedSlots.has(option.value)}
              >
                {option.label}
                {usedSlots.has(option.value) ? ' — already recorded' : ''}
              </option>
            ))}
          </select>
          {errors.slot && <p className="field-error">{errors.slot}</p>}
        </div>
      </div>

      <div className="form-field">
        <label htmlFor="reading-value">Glucose value</label>
        <div className="input-with-unit">
          <input
            id="reading-value"
            type="number"
            inputMode="numeric"
            min="40"
            max="600"
            step="1"
            placeholder="e.g. 110"
            value={form.value}
            onChange={(event) => updateField('value', event.target.value)}
            aria-invalid={Boolean(errors.value)}
            autoFocus
          />
          <span>mg/dl</span>
        </div>
        <p className="field-help">Whole number between 40 and 600 mg/dl.</p>
        {errors.value && <p className="field-error">{errors.value}</p>}
      </div>

      <div className="form-actions">
        <button className="btn btn-secondary" type="button" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
        <button className="btn btn-primary" type="submit" disabled={saving}>
          {saving ? 'Saving...' : isEditing ? 'Save changes' : 'Save reading'}
        </button>
      </div>
    </form>
  );
}
