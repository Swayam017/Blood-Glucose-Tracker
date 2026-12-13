import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Icon from './Icon';
import {
  SLOT_OPTIONS,
  formatChartDate,
  formatLongDate,
} from '../utils/format';

const LINE_COLORS = {
  morning: '#7b5cd6',
  after_breakfast: '#c94a64',
  after_lunch: '#2f8f6b',
  after_dinner: '#b07a2a',
};

/**
 * The API returns one row per reading. For the chart we group by date so a
 * day with several readings becomes one point per slot, and no reading is
 * lost or overwritten.
 */
export function buildChartData(readings = []) {
  const days = new Map();

  for (const reading of readings) {
    if (!days.has(reading.date)) {
      days.set(reading.date, { date: reading.date });
    }

    days.get(reading.date)[reading.slot] = reading.value;
  }

  return [...days.values()].sort((first, second) =>
    first.date.localeCompare(second.date)
  );
}

export default function MonthlyChart({ readings = [] }) {
  const data = buildChartData(readings);

  if (data.length === 0) {
    return (
      <div className="chart-empty">
        <span className="empty-icon">
          <Icon name="chart" size={24} />
        </span>
        <p>No readings for this period yet. The chart will appear after you add readings.</p>
      </div>
    );
  }

  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 18, left: 4, bottom: 4 }}>
          <CartesianGrid stroke="#eee6f8" strokeDasharray="4 4" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={formatChartDate}
            tick={{ fill: '#776f8f', fontSize: 12 }}
            tickMargin={10}
            minTickGap={18}
            axisLine={{ stroke: '#e9e2f5' }}
            tickLine={false}
          />
          <YAxis
            width={58}
            domain={[
              (minimum) => Math.max(0, minimum - 20),
              (maximum) => Math.min(650, maximum + 20),
            ]}
            tick={{ fill: '#776f8f', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            label={{
              value: 'mg/dl',
              angle: -90,
              position: 'insideLeft',
              fill: '#776f8f',
              fontSize: 11,
            }}
          />
          <Tooltip
            labelFormatter={(date) => formatLongDate(date)}
            formatter={(value, name) => [`${value} mg/dl`, name]}
            contentStyle={{
              borderRadius: 14,
              border: '1px solid #e9e2f5',
              boxShadow: '0 12px 30px rgba(75, 51, 130, 0.12)',
              fontSize: 13,
            }}
          />
          <Legend
            iconType="circle"
            iconSize={9}
            wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
          />
          {SLOT_OPTIONS.map((slot) => (
            <Line
              key={slot.value}
              type="monotone"
              dataKey={slot.value}
              name={slot.label}
              stroke={LINE_COLORS[slot.value]}
              strokeWidth={2}
              dot={{ r: 3 }}
              activeDot={{ r: 5 }}
              connectNulls
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
