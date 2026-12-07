import { useTranslation } from 'react-i18next';

import { percentScale } from '@/entities/product';

import type { SellerFeedbackProps } from './detail.types';

export function SellerFeedback({ seller }: SellerFeedbackProps) {
  const { t, i18n } = useTranslation('product');
  const { positivePercent, totalFeedback } = seller;
  if (positivePercent === null) {
    return <span>{t('noFeedback')}</span>;
  }
  const percent = new Intl.NumberFormat(i18n.language, { style: 'percent' });
  return (
    <span>
      {t('feedback', {
        percent: percent.format(positivePercent / percentScale),
        count: totalFeedback,
      })}
    </span>
  );
}
