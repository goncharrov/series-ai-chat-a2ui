'use client';

import { createComponentImplementation } from '@a2ui/react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart as RechartsLineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartPointsSchema, LineChartApi, type ChartPoint } from './LineChart.schema';
import styles from './LineChart.module.css';

// Цвета проверены на различимость, в том числе при дальтонизме.
const COLORS = ['#257de0', '#f47230', '#00b894'];

type Series = { name: string; color: string; points: ChartPoint[] };

const formatValue = (value: number) => value.toLocaleString('ru-RU', { maximumFractionDigits: 2 });

// Строка на каждую метку оси X: {label: "S1", values: [8.31, 8.45]}.
// Если у ряда нет такой метки, в values будет null и линия там прервётся.
function toRows(series: Series[]) {
  const labels = new Set(series.flatMap(({ points }) => points.map((point) => point.label)));
  return [...labels]
    .sort((a, b) => a.localeCompare(b, 'ru', { numeric: true }))
    .map((label) => ({
      label,
      values: series.map(({ points }) => points.find((point) => point.label === label)?.value ?? null),
    }));
}

export const LineChart = createComponentImplementation(LineChartApi, ({ props }) => {
  const series = props.series.flatMap(({ name, data }, index): Series[] => {
    const parsed = ChartPointsSchema.safeParse(data);
    return parsed.success ? [{ name: name ?? '', color: COLORS[index], points: parsed.data }] : [];
  });

  if (series.length === 0) {
    return <p className={styles.empty}>Нет данных для графика</p>;
  }

  const rows = toRows(series);

  return (
    <figure className={styles.figure}>
      <figcaption>
        <div className={styles.title}>{props.title}</div>
        <div className={styles.subtitle}>{props.valueLabel}</div>
      </figcaption>

      <ResponsiveContainer width="100%" height={260}>
        <RechartsLineChart data={rows} margin={{ top: 12, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="#e7e7e7" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={{ stroke: '#e7e7e7' }}
            tick={{ fill: '#666', fontSize: 12 }}
            padding={{ left: 16, right: 16 }}
          />
          <YAxis
            domain={['auto', 'auto']}
            niceTicks="snap125"
            width={40}
            tickLine={false}
            axisLine={false}
            tick={{ fill: '#666', fontSize: 12 }}
            tickFormatter={formatValue}
          />
          <Tooltip
            separator=": "
            formatter={(value) => formatValue(Number(value))}
            itemStyle={{ color: '#191919' }}
            labelStyle={{ color: '#666' }}
          />
          {series.length > 1 && (
            <Legend
              iconType="plainline"
              itemSorter={null}
              formatter={(name) => <span className={styles.legend}>{name}</span>}
            />
          )}
          {series.map(({ name, color }, index) => (
            <Line
              key={index}
              name={name}
              dataKey={(row: (typeof rows)[number]) => row.values[index]}
              type="linear"
              stroke={color}
              strokeWidth={2}
              dot={{ r: 4, fill: color, stroke: '#fff', strokeWidth: 2 }}
              activeDot={{
                r: 6,
                fill: color,
                stroke: '#fff',
                strokeWidth: 2,
              }}
              isAnimationActive={false}
            />
          ))}
        </RechartsLineChart>
      </ResponsiveContainer>

      <details className={styles.details}>
        <summary>Показать таблицей</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">{props.labelTitle}</th>
              {series.map(({ name }, index) => (
                <th key={index} scope="col">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ label, values }) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {values.map((value, index) => (
                  <td key={index}>{value === null ? '—' : formatValue(value)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
});
