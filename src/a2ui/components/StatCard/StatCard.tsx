'use client';

import { createComponentImplementation } from '@a2ui/react';
import { StatCardApi } from './StatCard.schema';
import styles from './StatCard.module.css';

export const StatCard = createComponentImplementation(StatCardApi, ({ props }) => (
  <div className={styles.card}>
    <div className={styles.label}>{props.label}</div>
    <div className={styles.value}>{props.value}</div>
  </div>
));
