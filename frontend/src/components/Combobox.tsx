import { useId, useMemo, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface Option {
  id: number;
  label: string;
  sub?: string | null;
}

/** A searchable select for picking an organization or contact. */
export default function Combobox({
  label,
  options,
  value,
  onChange,
  noneLabel,
  placeholder,
  invalid,
  errorId,
}: {
  label: string;
  options: Option[];
  value: number | null;
  onChange: (id: number | null) => void;
  /** When given, the list offers a "none" choice with this label. */
  noneLabel?: string;
  placeholder?: string;
  invalid?: boolean;
  errorId?: string;
}) {
  const listId = useId();
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const selected = options.find((o) => o.id === value) ?? null;

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = q ? options.filter((o) => `${o.label} ${o.sub ?? ''}`.toLowerCase().includes(q)) : options;
    const list: (Option | null)[] = [...matches];
    if (noneLabel !== undefined && !q) list.unshift(null);
    return list;
  }, [options, query, noneLabel]);

  function choose(item: Option | null) {
    onChange(item ? item.id : null);
    setQuery('');
    setOpen(false);
  }

  const shown = open ? query : selected ? selected.label : '';

  return (
    <div className="field">
      <label htmlFor={inputId}>{label}</label>
      <div className="combo">
        <input
          ref={inputRef}
          id={inputId}
          className="input"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-invalid={invalid || undefined}
          aria-describedby={errorId}
          autoComplete="off"
          placeholder={selected ? selected.label : (noneLabel ?? placeholder ?? 'Search')}
          value={shown}
          onFocus={() => {
            setOpen(true);
            setActive(0);
          }}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setOpen(true);
              setActive((a) => Math.min(a + 1, items.length - 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === 'Enter' && open) {
              e.preventDefault();
              if (items[active] !== undefined) choose(items[active]);
            } else if (e.key === 'Escape' && open) {
              e.stopPropagation();
              setOpen(false);
            }
          }}
        />
        <ChevronDown
          size={16}
          aria-hidden="true"
          style={{ position: 'absolute', right: 10, top: 11, color: 'var(--ink-faint)', pointerEvents: 'none' }}
        />
        {open && (
          <ul className="combo-list" id={listId} role="listbox" aria-label={label}>
            {items.length === 0 && <li className="none">No matches</li>}
            {items.map((item, i) => (
              <li
                key={item ? item.id : 'none'}
                role="option"
                aria-selected={i === active}
                className={item ? undefined : 'none'}
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(item);
                }}
                onMouseEnter={() => setActive(i)}
              >
                {item ? item.label : noneLabel}
                {item?.sub && (
                  <span className="muted" style={{ fontSize: 12 }}>
                    {' '}
                    · {item.sub}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
