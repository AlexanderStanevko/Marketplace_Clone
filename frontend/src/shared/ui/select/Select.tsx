import { useId, useRef } from 'react';
import type { FocusEvent, KeyboardEvent } from 'react';

import type { SelectProps } from './Select.types';
import { SelectPopup } from './SelectPopup';

import styles from './Select.module.css';

export function Select<T extends string>({
  label,
  value,
  options,
  icon,
  className,
  open,
  onOpenChange,
  onChange,
  search,
}: SelectProps<T>) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const selected = options.find((option) => option.value === value);

  function dismiss() {
    onOpenChange(false);
    trigger.current?.focus({ preventScroll: true });
  }

  function closeOnBlur(event: FocusEvent<HTMLDivElement>) {
    if (open && !event.currentTarget.contains(event.relatedTarget)) {
      onOpenChange(false);
    }
  }

  function openWithArrow(event: KeyboardEvent<HTMLButtonElement>) {
    if (!open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      onOpenChange(true);
    }
  }

  return (
    <div className={[styles.field, className].filter(Boolean).join(' ')} onBlur={closeOnBlur}>
      <button
        ref={trigger}
        type="button"
        className={styles.trigger}
        aria-label={label}
        aria-describedby={selected ? `${id}-value` : undefined}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        disabled={!selected}
        onClick={() => onOpenChange(!open)}
        onKeyDown={openWithArrow}
      >
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
        {selected && (
          <span className={styles.value} id={`${id}-value`} lang={selected.language}>
            {selected.code && <strong>{selected.code}</strong>}
            <span>{selected.label}</span>
          </span>
        )}
      </button>
      {open && (
        <SelectPopup
          id={id}
          label={label}
          value={value}
          options={options}
          onDismiss={dismiss}
          onSelect={(next) => {
            onChange(next);
            dismiss();
          }}
          {...(search ? { search } : {})}
        />
      )}
    </div>
  );
}
