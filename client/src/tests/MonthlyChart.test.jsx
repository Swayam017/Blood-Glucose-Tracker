import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import MonthlyChart, { buildChartData } from '../components/MonthlyChart';

describe('MonthlyChart', () => {
  it('groups multiple readings on the same day and sorts dates chronologically', () => {
    const data = buildChartData([
      { id: 3, date: '2026-12-12', slot: 'after_lunch', value: 140 },
      { id: 1, date: '2026-12-05', slot: 'morning', value: 95 },
      { id: 2, date: '2026-12-12', slot: 'morning', value: 102 },
    ]);

    expect(data).toEqual([
      { date: '2026-12-05', morning: 95 },
      { date: '2026-12-12', morning: 102, after_lunch: 140 },
    ]);
  });

  it('shows an empty chart state when there are no readings', () => {
    render(<MonthlyChart readings={[]} />);

    expect(
      screen.getByText(/no readings for this period yet/i)
    ).toBeInTheDocument();
  });
});
