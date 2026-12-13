import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ReadingForm from '../components/ReadingForm';
import * as readingsService from '../services/readingsService';
import { todayISO } from '../utils/format';

vi.mock('../services/readingsService', () => ({
  createReading: vi.fn(),
  updateReading: vi.fn(),
}));

describe('ReadingForm', () => {
  const today = todayISO();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders date, slot, glucose value fields and action buttons', () => {
    render(<ReadingForm onSaved={vi.fn()} onCancel={vi.fn()} />);

    expect(screen.getByLabelText(/date/i)).toHaveValue(today);
    expect(screen.getByLabelText(/time slot/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/glucose value/i)).toHaveValue(null);
    expect(screen.getByRole('button', { name: /save reading/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
  });

  it('validates empty glucose value', async () => {
    const user = userEvent.setup();
    render(<ReadingForm onSaved={vi.fn()} onCancel={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(screen.getByText('Please enter a glucose value.')).toBeInTheDocument();
    expect(readingsService.createReading).not.toHaveBeenCalled();
  });

  it('validates minimum glucose value (below 40)', async () => {
    const user = userEvent.setup();
    render(<ReadingForm onSaved={vi.fn()} onCancel={vi.fn()} />);

    await user.type(screen.getByLabelText(/glucose value/i), '39');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(
      screen.getByText('Value must be between 40 and 600 mg/dl.')
    ).toBeInTheDocument();
    expect(readingsService.createReading).not.toHaveBeenCalled();
  });

  it('validates maximum glucose value (above 600)', async () => {
    const user = userEvent.setup();
    render(<ReadingForm onSaved={vi.fn()} onCancel={vi.fn()} />);

    await user.type(screen.getByLabelText(/glucose value/i), '601');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(
      screen.getByText('Value must be between 40 and 600 mg/dl.')
    ).toBeInTheDocument();
    expect(readingsService.createReading).not.toHaveBeenCalled();
  });

  it('validates decimal glucose values', async () => {
    const user = userEvent.setup();
    render(<ReadingForm onSaved={vi.fn()} onCancel={vi.fn()} />);

    await user.type(screen.getByLabelText(/glucose value/i), '110.5');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(
      screen.getByText('Value must be between 40 and 600 mg/dl.')
    ).toBeInTheDocument();
    expect(readingsService.createReading).not.toHaveBeenCalled();
  });

  it('validates future dates', async () => {
    const user = userEvent.setup();
    const tomorrowDate = new Date();
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);
    const tomorrow = `${tomorrowDate.getFullYear()}-${String(
      tomorrowDate.getMonth() + 1
    ).padStart(2, '0')}-${String(tomorrowDate.getDate()).padStart(2, '0')}`;

    render(<ReadingForm onSaved={vi.fn()} onCancel={vi.fn()} />);

    const dateInput = screen.getByLabelText(/date/i);
    await user.clear(dateInput);
    await user.type(dateInput, tomorrow);
    await user.type(screen.getByLabelText(/glucose value/i), '110');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(screen.getByText('Date cannot be in the future.')).toBeInTheDocument();
    expect(readingsService.createReading).not.toHaveBeenCalled();
  });

  it('supports slot selection and date selection on submission', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    const createdReading = {
      id: 42,
      date: '2026-12-10',
      slot: 'after_lunch',
      value: 135,
    };
    readingsService.createReading.mockResolvedValueOnce(createdReading);

    render(<ReadingForm onSaved={onSaved} onCancel={vi.fn()} />);

    const dateInput = screen.getByLabelText(/date/i);
    await user.clear(dateInput);
    await user.type(dateInput, '2026-12-10');
    await user.selectOptions(screen.getByLabelText(/time slot/i), 'after_lunch');
    await user.type(screen.getByLabelText(/glucose value/i), '135');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    await waitFor(() => {
      expect(readingsService.createReading).toHaveBeenCalledWith({
        date: '2026-12-10',
        slot: 'after_lunch',
        value: 135,
      });
    });

    expect(onSaved).toHaveBeenCalledWith(createdReading, false);
  });

  it('disables buttons and shows saving label while submitting', async () => {
    const user = userEvent.setup();
    let resolveCreate;
    readingsService.createReading.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveCreate = resolve;
        })
    );

    render(<ReadingForm onSaved={vi.fn()} onCancel={vi.fn()} />);

    await user.type(screen.getByLabelText(/glucose value/i), '115');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    const savingButton = screen.getByRole('button', { name: /saving\.\.\./i });
    const cancelButton = screen.getByRole('button', { name: /cancel/i });
    expect(savingButton).toBeDisabled();
    expect(cancelButton).toBeDisabled();

    resolveCreate({ id: 1, date: today, slot: 'morning', value: 115 });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /save reading/i })).toBeEnabled();
    });
  });

  it('displays API validation errors returned by the server', async () => {
    const user = userEvent.setup();
    readingsService.createReading.mockRejectedValueOnce({
      response: {
        data: {
          message: 'You already have an After lunch reading for this date.',
        },
      },
    });

    render(<ReadingForm onSaved={vi.fn()} onCancel={vi.fn()} />);

    await user.selectOptions(screen.getByLabelText(/time slot/i), 'after_lunch');
    await user.type(screen.getByLabelText(/glucose value/i), '140');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You already have an After lunch reading for this date.'
    );
  });

  it('pre-fills fields and calls updateReading when editing an existing reading', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    const existing = {
      id: 9,
      date: '2026-12-11',
      slot: 'after_breakfast',
      value: 148,
    };
    const updated = { ...existing, slot: 'after_dinner', value: 132 };
    readingsService.updateReading.mockResolvedValueOnce(updated);

    render(
      <ReadingForm
        reading={existing}
        readings={[
          existing,
          { id: 10, date: '2026-12-11', slot: 'morning', value: 98 },
        ]}
        onSaved={onSaved}
        onCancel={vi.fn()}
      />
    );

    expect(screen.getByLabelText(/date/i)).toHaveValue('2026-12-11');
    expect(screen.getByLabelText(/time slot/i)).toHaveValue('after_breakfast');
    expect(screen.getByLabelText(/glucose value/i)).toHaveValue(148);
    expect(screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument();

    // Morning is occupied by another reading on 2026-12-11; after_breakfast (its own slot) stays enabled
    expect(screen.getByRole('option', { name: /morning/i })).toBeDisabled();
    expect(screen.getByRole('option', { name: /after breakfast/i })).toBeEnabled();

    await user.selectOptions(screen.getByLabelText(/time slot/i), 'after_dinner');
    const valueInput = screen.getByLabelText(/glucose value/i);
    await user.clear(valueInput);
    await user.type(valueInput, '132');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(readingsService.updateReading).toHaveBeenCalledWith(9, {
        date: '2026-12-11',
        slot: 'after_dinner',
        value: 132,
      });
    });

    expect(onSaved).toHaveBeenCalledWith(updated, true);
  });
});
