import { useTranslation } from 'react-i18next';

import { paymentOptions } from './checkout-policy';
import type { PaymentOptionsProps } from './checkout.types';

import styles from './PaymentOptions.module.css';

export function PaymentOptions({ disabled, payment, onChange }: PaymentOptionsProps) {
  const { t } = useTranslation('checkout');
  return (
    <fieldset disabled={disabled} className={styles.payment}>
      <legend>{t('payment')}</legend>
      <p>{t('paymentNote')}</p>
      <div className={styles.options}>
        {paymentOptions.map((option) => (
          <label key={option}>
            <input
              type="radio"
              name="payment"
              checked={payment === option}
              onChange={() => onChange(option)}
            />
            <strong>
              {t(option === paymentOptions[0] ? 'simulatedSuccess' : 'simulatedDecline')}
            </strong>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
