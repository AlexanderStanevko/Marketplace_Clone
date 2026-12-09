import { useId, useRef, useState } from 'react';
import type { FocusEvent, KeyboardEvent, SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import {
  maxSearchCharacters,
  newCatalogSearch,
  normalizeSearch,
  productPath,
} from '@/entities/product';
import { Button, Input } from '@/shared/ui';

import type { SearchFormProps } from './ProductSearch.types';
import { SuggestionPanel } from './SuggestionPanel';
import { useSuggestions } from './useSuggestions';

import styles from './ProductSearch.module.css';

const noActiveOption = -1;
const escapeKey = 'Escape';

export function SearchCombobox({ catalogTo, initialQuery, icon }: SearchFormProps) {
  const { t } = useTranslation('search');
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [draft, setDraft] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(noActiveOption);

  const query = normalizeSearch(draft);
  const expanded = open && Boolean(query);
  const { data, error, isPending, refetch } = useSuggestions(open ? (query ?? '') : '');
  const items = isPending ? [] : (data ?? []);
  const activeItem = expanded ? items[active] : undefined;
  function close() {
    setOpen(false);
    setActive(noActiveOption);
  }
  function change(text: string) {
    setDraft(text);
    setOpen(true);
    setActive(noActiveOption);
  }
  function clear() {
    change('');
    input.current?.focus();
  }

  function submit(slug?: string) {
    if (query !== null) {
      setDraft(query);
      close();
      const destination = slug ? productPath(slug) : null;
      void navigate(destination ?? { pathname: catalogTo, search: newCatalogSearch(query) });
    }
  }

  function moveActive(direction: 'next' | 'previous') {
    setOpen(true);
    const count = items.length;
    if (count) {
      const step = direction === 'next' ? 1 : -1;
      const start = step > 0 ? 0 : count - 1;
      setActive((current) =>
        current === noActiveOption || current >= count ? start : (current + step + count) % count,
      );
    }
  }

  function handleBlur(event: FocusEvent<HTMLElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      close();
    }
  }
  function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    submit();
  }

  function handleKeys(event: KeyboardEvent<HTMLInputElement>) {
    const actions: Partial<Record<string, () => void>> = {
      [escapeKey]: close,
      ArrowDown: () => moveActive('next'),
      ArrowUp: () => moveActive('previous'),
      Enter: () => submit(activeItem?.slug),
    };
    const { key, nativeEvent } = event;
    if (nativeEvent.isComposing || !Object.hasOwn(actions, key)) {
      return;
    }
    if (key !== escapeKey || open) {
      event.preventDefault();
    }
    actions[key]?.();
  }

  return (
    <search aria-label={t('landmark')} onBlur={handleBlur}>
      <form className={styles.search} onSubmit={handleSubmit}>
        <Input
          ref={input}
          type="search"
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- The shared Input renders a native input with an editable combobox popup.
          role="combobox"
          label={t('label')}
          hideLabel
          placeholder={t('placeholder')}
          leadingIcon={icon}
          trailingAction={
            draft && (
              <Button
                variant="quiet"
                className={styles.clear}
                aria-label={t('clear')}
                onClick={clear}
              >
                <span className={styles.clearIcon} aria-hidden="true" />
              </Button>
            )
          }
          className={styles.input}
          autoComplete="off"
          enterKeyHint="search"
          value={draft}
          aria-expanded={expanded}
          aria-autocomplete="list"
          aria-controls={expanded ? listId : undefined}
          aria-activedescendant={activeItem ? `${listId}-${active}` : undefined}
          error={query === null ? t('invalid', { count: maxSearchCharacters }) : undefined}
          onFocus={() => setOpen(true)}
          onChange={(event) => change(event.target.value)}
          onKeyDown={handleKeys}
        />
        {expanded && (
          <SuggestionPanel
            id={listId}
            active={active}
            items={items}
            pending={isPending}
            error={error}
            onSelect={(item) => submit(item.slug)}
            onRetry={() => void refetch()}
          />
        )}
      </form>
    </search>
  );
}
