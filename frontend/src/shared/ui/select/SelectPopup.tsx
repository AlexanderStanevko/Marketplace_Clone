import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';

import { Input } from '../input/Input';
import { SearchIcon } from '../search-icon/SearchIcon';
import type { SelectPopupProps } from './Select.types';

import styles from './Select.module.css';

export function SelectPopup<T extends string>({
  id,
  label,
  value,
  options,
  search,
  onSelect,
  onDismiss,
}: SelectPopupProps<T>) {
  const [filter, setFilter] = useState('');
  const [active, setActive] = useState<T | undefined>(value);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const term = filter.trim().toLocaleLowerCase(search?.locale);
  const visible = term
    ? options.filter((option) =>
        [option.code, option.label].some((text) =>
          text?.toLocaleLowerCase(search?.locale).includes(term),
        ),
      )
    : options;
  const current = Math.max(
    0,
    visible.findIndex((option) => option.value === active),
  );
  const activeId = visible[current] ? `${id}-${current}` : undefined;

  useEffect(() => {
    (input.current ?? list.current)?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const region = list.current;
    const item = activeId ? document.getElementById(activeId) : null;
    if (region && item) {
      const { offsetTop, offsetHeight } = item;
      region.scrollTop = Math.min(
        offsetTop,
        Math.max(region.scrollTop, offsetTop + offsetHeight - region.clientHeight),
      );
    }
  }, [activeId]);

  function handleKeys(event: KeyboardEvent<HTMLElement>) {
    if (event.nativeEvent.isComposing) {
      return;
    }
    const fromInput = event.target === input.current;
    const actions: Partial<Record<string, () => void>> = {
      ArrowDown: () => setActive(visible[Math.min(current + 1, visible.length - 1)]?.value),
      ArrowUp: () => setActive(visible[Math.max(current - 1, 0)]?.value),
      ...(!fromInput && {
        Home: () => setActive(visible[0]?.value),
        End: () => setActive(visible.at(-1)?.value),
      }),
      Enter: () => {
        const option = visible[current];
        if (option) {
          onSelect(option.value);
        }
      },
      Escape: onDismiss,
    };
    if (Object.hasOwn(actions, event.key)) {
      event.preventDefault();
      actions[event.key]?.();
    }
  }

  return (
    <div className={styles.popup}>
      {search && (
        <Input
          ref={input}
          type="search"
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- The editable combobox uses a native input backed by this listbox.
          role="combobox"
          label={search.label}
          hideLabel
          placeholder={search.label}
          aria-expanded="true"
          aria-controls={id}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          autoComplete="off"
          leadingIcon={<SearchIcon />}
          className={styles.search}
          value={filter}
          onChange={(event) => {
            setFilter(event.currentTarget.value);
            setActive(undefined);
            list.current?.scrollTo({ top: 0 });
          }}
          onKeyDown={handleKeys}
        />
      )}
      <div
        ref={list}
        id={id}
        className={styles.options}
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- Styled, interactive listbox for the optional editable combobox.
        role="listbox"
        aria-label={label}
        aria-activedescendant={activeId}
        tabIndex={search ? -1 : 0}
        onKeyDown={handleKeys}
      >
        {visible.map((option, index) => (
          <button
            id={`${id}-${index}`}
            key={option.value}
            type="button"
            // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- Native button provides pointer activation inside the custom listbox.
            role="option"
            tabIndex={-1}
            aria-selected={value === option.value}
            data-active={index === current || undefined}
            className={styles.option}
            lang={option.language}
            onClick={() => onSelect(option.value)}
          >
            <span className={styles.value}>
              {option.code && <strong>{option.code}</strong>}
              <span>{option.label}</span>
            </span>
            {value === option.value && <span className={styles.check} aria-hidden="true" />}
          </button>
        ))}
      </div>
      {search && visible.length === 0 && <output className={styles.empty}>{search.empty}</output>}
    </div>
  );
}
