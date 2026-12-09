import { useTranslation } from 'react-i18next';

import { percentScale } from '@/entities/product';
import { localeForLanguage } from '@/shared/i18n';

import type { SellerFeedbackProps } from './detail.types';
import { sellerRatingBand } from './seller-rating';

import styles from './SellerFeedback.module.css';

export function SellerFeedback({ seller, id }: SellerFeedbackProps) {
  const { t, i18n } = useTranslation('product');
  const { positivePercent, totalFeedback } = seller;
  if (positivePercent === null) {
    return (
      <span id={id} className={styles.feedback}>
        {t('noFeedback')}
      </span>
    );
  }
  const locale = localeForLanguage(i18n.language);
  const percent = new Intl.NumberFormat(locale, { style: 'percent' });
  const count = new Intl.NumberFormat(locale);
  return (
    <span id={id} className={styles.feedback}>
      <strong className={styles.score} data-rating={sellerRatingBand(positivePercent)}>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        >
          <path d="M7 10v10H4V10h3Zm0 10h10a2 2 0 0 0 2-1.6l1-5.8a2 2 0 0 0-2-2.6h-4V6a2 2 0 0 0-2-2L7 10" />
        </svg>
        {percent.format(positivePercent / percentScale)}
      </strong>
      <span className={styles.spoken}> {t('positiveFeedback')}</span>{' '}
      {t('feedback', {
        count: totalFeedback,
        formattedCount: count.format(totalFeedback),
      })}
    </span>
  );
}
