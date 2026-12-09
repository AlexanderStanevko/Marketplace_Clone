import { useTranslation } from 'react-i18next';

import { Artwork } from '@/shared/ui';

import type { DetailContentProps } from './detail.types';

import styles from './DetailContent.module.css';

export function DetailContent({ detail, pending }: DetailContentProps) {
  const { t, i18n } = useTranslation('product');
  const { product, description, genres, artwork } = detail;
  const { game } = detail.characteristics;
  const releaseDate =
    game?.releaseDate &&
    new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeZone: 'UTC' }).format(
      new Date(game.releaseDate),
    );
  const facts = [
    { label: t('developer'), value: game?.developer },
    { label: t('publisher'), value: game?.publisher },
    { label: t('releaseDate'), value: releaseDate },
    { label: t('genres'), value: genres.map((genre) => genre.name).join(', ') },
  ].filter(({ value }) => value);

  return (
    <div className={styles.details} inert={pending}>
      <section>
        <h2>{t('about')}</h2>
        <p className={styles.description}>{description}</p>
      </section>
      {facts.length > 0 && (
        <section className={styles.characteristics}>
          <h2>{t('characteristics')}</h2>
          <dl>
            {facts.map(({ label, value }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {artwork.length > 0 && (
        <section className={styles.gallery}>
          <h2>{t('artwork')}</h2>
          <div>
            {artwork.map((image) => (
              <Artwork
                key={image.id}
                path={image.path}
                alt={image.alt ?? t('artworkAlt', { name: product.name })}
                loading="lazy"
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
