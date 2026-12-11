'use client';

import { createComponentImplementation } from '@a2ui/react';
import Image from 'next/image';
import { ShowCardApi, ShowSchema } from './ShowCard.schema';
import styles from './ShowCard.module.css';

export const ShowCard = createComponentImplementation(ShowCardApi, ({ props }) => {
  const parsed = ShowSchema.safeParse(props.show);
  if (!parsed.success) return <p>Нет данных о сериале</p>;

  const { name, year, rating, genres, image, url } = parsed.data;

  return (
    <article className={styles.card}>
      {image ? (
        // unoptimized: браузер берёт постер прямо с TVmaze, без обработки на нашем сервере
        <Image className={styles.poster} src={image} alt={`Постер: ${name}`} width={84} height={118} unoptimized />
      ) : (
        <div className={styles.poster} aria-hidden />
      )}

      <div className={styles.body}>
        <h3 className={styles.title}>
          <a href={url} target="_blank" rel="noreferrer">
            {name}
          </a>
          {year && <span className={styles.year}> {year}</span>}
        </h3>
        <p className={styles.meta}>
          <strong>{rating === null ? 'Без рейтинга' : `★ ${rating.toLocaleString('ru-RU')}`}</strong>
          {genres.map((genre) => (
            <span key={genre} className={styles.genre}>
              {genre}
            </span>
          ))}
        </p>
        <p className={styles.note}>{props.note}</p>
      </div>
    </article>
  );
});
