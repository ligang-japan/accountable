import { NavLink } from 'react-router-dom';
import { Building2, DollarSign, LayoutGrid, Plus, Users, Kanban } from 'lucide-react';
import GlobalSearch from './GlobalSearch';
import ThemeToggle from './ThemeToggle';

const TABS = [
  { to: '/', label: 'Dashboard', icon: LayoutGrid, end: true },
  { to: '/organizations', label: 'Organizations', icon: Building2 },
  { to: '/contacts', label: 'Contacts', icon: Users },
  { to: '/deals', label: 'Deals', icon: DollarSign },
  { to: '/pipeline', label: 'Pipeline', icon: Kanban },
];

export default function TopBar({ onAddDeal }: { onAddDeal: () => void }) {
  return (
    <header className="topbar">
      <NavLink to="/" className="wordmark" aria-label="Accountable home">
        <i aria-hidden="true">A</i>Accountable
      </NavLink>
      <nav className="tabs" aria-label="Sections">
        {TABS.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `tab${isActive ? ' active' : ''}`}>
            <Icon size={16} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
      <GlobalSearch />
      <ThemeToggle />
      <button type="button" className="btn primary" onClick={onAddDeal}>
        <Plus size={16} aria-hidden="true" />
        Add deal
      </button>
    </header>
  );
}
