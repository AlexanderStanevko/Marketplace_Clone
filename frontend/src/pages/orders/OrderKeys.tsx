import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { revealPurchasedKeys } from '@/entities/order';
import type { PurchasedKey } from '@/entities/order';
import { getApiErrorKey } from '@/shared/i18n';
import { Button } from '@/shared/ui';

import type { OrderKeysProps } from './OrderPage.types';

import styles from './OrdersPage.module.css';

export function OrderKeys({ owner, id, items }: OrderKeysProps) {
  const { t } = useTranslation('checkout');
  const { t: errorText } = useTranslation('errors');
  const request = useRef<AbortController | null>(null);
  const [keys, setKeys] = useState<PurchasedKey[]>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>();
  const [copied, setCopied] = useState<boolean>();
  useEffect(() => () => request.current?.abort(), []);

  function hide() {
    request.current?.abort();
    request.current = null;
    setKeys(undefined);
    setPending(false);
    setError(undefined);
    setCopied(undefined);
  }

  async function reveal() {
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setError(undefined);
    try {
      const result = await revealPurchasedKeys(owner, id, controller.signal);
      if (!controller.signal.aborted) {
        setKeys(result);
      }
    } catch (failure) {
      if (!controller.signal.aborted) {
        setError(failure);
      }
    } finally {
      if (!controller.signal.aborted) {
        setPending(false);
      }
    }
  }

  async function copy(value: string) {
    const current = request.current;
    try {
      await navigator.clipboard.writeText(value);
      if (current && !current.signal.aborted) {
        setCopied(true);
      }
    } catch {
      if (current && !current.signal.aborted) {
        setCopied(false);
      }
    }
  }

  return (
    <section className={styles.panel} aria-label={t('activationKeys')}>
      <h2>{t('activationKeys')}</h2>
      <p className={styles.muted}>{t('keyInstructions')}</p>
      {keys || pending ? (
        <Button variant="quiet" className={styles.reveal} onClick={hide}>
          {t('hideKeys')}
        </Button>
      ) : (
        <Button className={styles.reveal} onClick={() => void reveal()}>
          {t('reveal')}
        </Button>
      )}
      {pending && <output>{t('loadingKeys')}</output>}
      {error !== undefined && <p role="alert">{errorText(getApiErrorKey(error))}</p>}
      {keys && !keys.length && <p>{t('noKeys')}</p>}
      {keys &&
        items.map((item) => {
          const purchased = keys.filter((entry) => entry.lineId === item.id);
          return purchased.length ? (
            <div key={item.id}>
              <h3>{item.productName}</h3>
              <ul className={styles.list}>
                {purchased.map((entry) => (
                  <li className={styles.key} key={entry.id}>
                    <code>{entry.value}</code>
                    <Button variant="quiet" onClick={() => void copy(entry.value)}>
                      {t('copy')}
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null;
        })}
      {copied !== undefined && <output>{t(copied ? 'copied' : 'copyFailed')}</output>}
    </section>
  );
}
