import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { revealPurchasedKeys } from '@/entities/order';
import type { PurchasedKey } from '@/entities/order';
import { getApiErrorKey } from '@/shared/i18n';
import { Button, Toast, useToast } from '@/shared/ui';

import type { OrderKeysProps } from './OrderPage.types';

import styles from './OrderKeys.module.css';

export function OrderKeys({ owner, id, items }: OrderKeysProps) {
  const { t } = useTranslation('checkout');
  const { t: errorText } = useTranslation('errors');
  const titleId = useId();
  const contentId = useId();
  const request = useRef<AbortController | null>(null);
  const [keys, setKeys] = useState<PurchasedKey[]>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>();
  const { notice, announce } = useToast();
  useEffect(() => () => request.current?.abort(), []);

  function hide() {
    request.current?.abort();
    request.current = null;
    setKeys(undefined);
    setPending(false);
    setError(undefined);
    announce(undefined);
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
        announce({ message: t('copied'), tone: 'success' });
      }
    } catch {
      if (current && !current.signal.aborted) {
        announce({ message: t('copyFailed'), tone: 'error' });
      }
    }
  }

  return (
    <section className={styles.panel} aria-labelledby={titleId}>
      <header className={styles.header}>
        <div>
          <h2 id={titleId}>{t('activationKeys')}</h2>
          <p>{t('keyInstructions')}</p>
        </div>
        <Button
          variant={keys || pending ? 'quiet' : 'primary'}
          aria-expanded={!!keys || pending || error !== undefined}
          aria-controls={contentId}
          onClick={keys || pending ? hide : () => void reveal()}
        >
          {t(keys || pending ? 'hideKeys' : 'reveal')}
        </Button>
      </header>
      <div
        className={styles.content}
        id={contentId}
        hidden={!keys && !pending && error === undefined}
      >
        {pending && <output>{t('loadingKeys')}</output>}
        {error !== undefined && <p role="alert">{errorText(getApiErrorKey(error))}</p>}
        {keys && !keys.length && <p>{t('noKeys')}</p>}
        {keys &&
          items.map((item) => {
            const purchased = keys.filter((entry) => entry.lineId === item.id);
            return purchased.length ? (
              <div className={styles.product} key={item.id}>
                <h3>{item.productName}</h3>
                <ol className={styles.list}>
                  {purchased.map((entry, index) => (
                    <li className={styles.key} key={entry.id}>
                      <code>{entry.value}</code>
                      <Button
                        aria-label={t('copyLabel', {
                          number: index + 1,
                          product: item.productName,
                        })}
                        onClick={() => void copy(entry.value)}
                      >
                        {t('copy')}
                      </Button>
                    </li>
                  ))}
                </ol>
              </div>
            ) : null;
          })}
      </div>
      <Toast notice={notice} />
    </section>
  );
}
