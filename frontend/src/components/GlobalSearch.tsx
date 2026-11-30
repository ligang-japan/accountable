import { Building2, DollarSign, Search, User } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useContacts, useDeals, useOrganizations } from '../api/hooks';

interface Hit {
  key: string;
  to: string;
  label: string;
  sub: string | null;
  icon: typeof Building2;
}

/** Search organizations, contacts and deals by name from the top bar. */
export default function GlobalSearch() {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const navigate = useNavigate();
  const orgs = useOrganizations();
  const people = useContacts();
  const deals = useDeals();

  const hits = useMemo<Hit[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const has = (...s: (string | null)[]) => s.some((x) => x?.toLowerCase().includes(q));
    return [
      ...(orgs.data ?? [])
        .filter((o) => has(o.name, o.industry))
        .map((o) => ({
          key: `o${o.id}`,
          to: `/organizations/${o.id}`,
          label: o.name,
          sub: o.industry,
          icon: Building2,
        })),
      ...(people.data ?? [])
        .filter((c) => has(c.name, c.email, c.organization_name))
        .map((c) => ({
          key: `c${c.id}`,
          to: `/contacts/${c.id}`,
          label: c.name,
          sub: c.organization_name,
          icon: User,
        })),
      ...(deals.data ?? [])
        .filter((d) => has(d.name, d.organization_name))
        .map((d) => ({
          key: `d${d.id}`,
          to: `/deals/${d.id}`,
          label: d.name,
          sub: d.stage,
          icon: DollarSign,
        })),
    ].slice(0, 10);
  }, [query, orgs.data, people.data, deals.data]);

  function go(hit: Hit) {
    navigate(hit.to);
    setQuery('');
    setOpen(false);
  }

  return (
    <div className="combo global-search">
      <label className="search">
        <Search size={16} aria-hidden="true" />
        <span className="sr-only">Search everything</span>
        <input
          type="search"
          placeholder="Search everything"
          role="combobox"
          aria-expanded={open && hits.length > 0}
          aria-controls="global-search-list"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') setActive((a) => Math.min(a + 1, hits.length - 1));
            if (e.key === 'ArrowUp') setActive((a) => Math.max(a - 1, 0));
            if (e.key === 'Enter' && hits[active]) go(hits[active]);
            if (e.key === 'Escape') setOpen(false);
          }}
        />
      </label>
      {open && query.trim() && (
        <ul
          className="combo-list"
          id="global-search-list"
          role="listbox"
          aria-label="Search results"
          style={{ width: 340, left: 'auto' }}
        >
          {hits.length === 0 && <li className="none">Nothing matches “{query.trim()}”.</li>}
          {hits.map((hit, i) => (
            <li
              key={hit.key}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                go(hit);
              }}
              onMouseEnter={() => setActive(i)}
              style={{ display: 'flex', gap: 10, alignItems: 'center' }}
            >
              <hit.icon size={15} aria-hidden="true" style={{ color: 'var(--ink-muted)', flex: 'none' }} />
              <span style={{ minWidth: 0 }}>
                {hit.label}
                {hit.sub && (
                  <span className="muted" style={{ fontSize: 12 }}>
                    {' '}
                    · {hit.sub}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
