'use client';

import { createComponentImplementation } from '@a2ui/react';
import { Bar, LabelList, BarChart as RechartsBarChart, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { BarChartApi } from './BarChart.schema';
import styles from './BarChart.module.css';

const ROW_HEIGHT = 40;

const formatValue = (value: unknown) => Number(value).toLocaleString('ru-RU', { maximumFractionDigits: 2 });

export const BarChart = createComponentImplementation(BarChartApi, ({ props }) => {
  const rows = props.bars.flatMap(({ label, value }) => (typeof value === 'number' ? [{ label, value }] : []));

  if (rows.length === 0) return <p>Нет данных для графика</p>;

  return (
    <figure className={styles.figure}>
      <figcaption>
        <div className={styles.title}>{props.title}</div>
        <div className={styles.subtitle}>{props.valueLabel}</div>
      </figcaption>

      <ResponsiveContainer width="100%" height={rows.length * ROW_HEIGHT + 8}>
        <RechartsBarChart data={rows} layout="vertical" margin={{ top: 4, right: 48, bottom: 4, left: 0 }}>
          {/* Столбцы начинаются с нуля, иначе их длины нельзя сравнивать. */}
          <XAxis type="number" domain={[0, 'dataMax']} hide />
          <YAxis
            type="category"
            dataKey="label"
            width={140}
            tickLine={false}
            axisLine={{ stroke: '#d1d5db' }}
            tick={{ fill: '#191919', fontSize: 13 }}
          />
          <Bar dataKey="value" fill="#257de0" barSize={20} radius={[0, 4, 4, 0]} isAnimationActive={false}>
            <LabelList dataKey="value" position="right" fill="#191919" fontSize={13} formatter={formatValue} />
          </Bar>
        </RechartsBarChart>
      </ResponsiveContainer>
    </figure>
  );
});
