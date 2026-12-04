import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CalendarDays,
  Clock,
  Kanban,
  DollarSign,
  FileText,
  Mail,
  Phone,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDashboard, useFollowUps, useMarkDone } from '../api/hooks';
import type { Activity, Dashboard as DashboardData } from '../api/types';
import Funnel from '../components/charts/Funnel';
import { monthLabel } from '../components/charts/months';
import RevenueLine, { type LineMode } from '../components/charts/RevenueLine';
import StageSplitBar from '../components/charts/StageSplitBar';
import WonLostBars from '../components/charts/WonLostBars';
import SidePanel from '../components/SidePanel';
import { useToast } from '../components/Toast';
import { followUpState, formatShortDate, formatWhenParts } from '../lib/dates';
import { formatMoney, formatShortMoney } from '../lib/money';
import { plural } from '../lib/stages';
import { LoadState } from './LoadState';

function greeting(now = new Date()): string {
  const h = now.getHours();
  return h < 12 ? 'Good morning.' : h < 18 ? 'Good afternoon.' : 'Good evening.';
}

function Change({
  now,
  before,
  lastMonth,
  money,
}: {
  now: number;
  before: number;
  lastMonth: string;
  money?: boolean;
}) {
  if (now === before) return <span className="change flat">Same as {lastMonth}</span>;
  const up = now > before;
  const Icon = up ? ArrowUp : ArrowDown;
  let text: string;
  if (money)
    text = before
      ? `${Math.round((Math.abs(now - before) / before) * 100)}% vs ${lastMonth}`
      : `up from $0 in ${lastMonth}`;
  else text = `${Math.abs(now - before)} vs ${lastMonth}`;
  return (
    <span className={`change ${up ? 'up' : 'down'}`}>
      <Icon size={12} aria-label={up ? 'up' : 'down'} />
      {text}
    </span>
  );
}

function Hero({ d }: { d: DashboardData }) {
  const [mode, setMode] = useState<LineMode>('revenue');
  const lastMonth = monthLabel(d.months[d.months.length - 2].month);
  const [y, m, day] = d.today.split('-').map(Number);
  const dateText = new Date(y, m - 1, day).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return (
    <section className="midnight dash-hero" aria-label="Revenue">
      <div className="hero-left">
        <p className="greet serif" data-testid="greeting">
          {greeting()}
          <br />
          {d.greeting_fact.kind === 'best_month' ? (
            <>
              {d.greeting_fact.month_name} is your <span className="accent">best month</span> this year.
            </>
          ) : (
            <>Today is {dateText}.</>
          )}
        </p>
        <div className="lab" style={{ marginTop: 24 }}>
          Revenue won, last 12 months
        </div>
        <div className="huge num" data-testid="revenue-12m">
          {formatMoney(d.revenue_won_12m)}
        </div>
        <div className="mini">
          <div>
            <div className="lab">Won this month</div>
            <div className="v num" data-testid="revenue-this-month">
              {formatMoney(d.revenue_won_this_month)}
            </div>
            <Change now={d.revenue_won_this_month} before={d.revenue_won_last_month} lastMonth={lastMonth} money />
          </div>
          <div>
            <div className="lab">Deals won this month</div>
            <div className="v num" data-testid="deals-won-this-month">
              {d.deals_won_this_month}
            </div>
            <Change now={d.deals_won_this_month} before={d.deals_won_last_month} lastMonth={lastMonth} />
          </div>
        </div>
      </div>
      <div className="hero-chart">
        <div className="chart-head">
          <h2>{mode === 'revenue' ? 'Revenue won by month' : 'Deals won by month'}</h2>
          <div className="seg" role="group" aria-label="Show revenue or deals">
            <button type="button" aria-pressed={mode === 'revenue'} onClick={() => setMode('revenue')}>
              Revenue
            </button>
            <button type="button" aria-pressed={mode === 'deals'} onClick={() => setMode('deals')}>
              Deals
            </button>
          </div>
        </div>
        <div data-testid="revenue-line">
          <RevenueLine months={d.months} mode={mode} />
        </div>
      </div>
    </section>
  );
}

function Tiles({ d }: { d: DashboardData }) {
  const c = d.follow_up_counts;
  return (
    <div className="tiles">
      <section className="panel tile pipe" aria-label="Open pipeline">
        <div className="tile-row">
          <div className="tile-icon" style={{ background: 'var(--sea-green-soft)', color: 'var(--sea-green-text)' }}>
            <Kanban size={22} aria-hidden="true" />
          </div>
          <div>
            <div className="l">Open pipeline</div>
            <div className="v num" data-testid="open-value">
              {formatMoney(d.open_value)}
            </div>
            <div className="s">
              {plural(d.open_count, 'open deal')}, {d.late_count} running late
            </div>
          </div>
        </div>
        <div style={{ marginTop: 16 }}>
          <StageSplitBar parts={d.open_by_stage.map((s) => ({ stage: s.stage, value: s.value }))} />
        </div>
      </section>
      <section className="panel tile" aria-label="Expected revenue">
        <div className="tile-icon" style={{ background: 'var(--cerulean-soft)', color: 'var(--cerulean-text)' }}>
          <DollarSign size={22} aria-hidden="true" />
        </div>
        <div>
          <div className="l">Expected revenue</div>
          <div className="v num" data-testid="expected-revenue">
            {formatMoney(d.expected_revenue)}
          </div>
          <div className="s">Each open deal’s value × probability</div>
        </div>
      </section>
      <section className="panel tile alert" aria-label="Overdue follow-ups">
        <div className="tile-icon" style={{ background: 'var(--raspberry)', color: 'var(--white)' }}>
          <Clock size={22} aria-hidden="true" />
        </div>
        <div>
          <div className="l">Overdue follow-ups</div>
          <div className="v num" data-testid="overdue-count">
            {c.overdue}
          </div>
          <div className="s">
            {c.today} due today, {c.next_7_days} in the next 7 days
          </div>
        </div>
      </section>
    </div>
  );
}

/** What a follow-up or activity is about, as a link: "Org – Deal" or "Contact, Org". */
function About({ a }: { a: Activity }) {
  if (a.deal_id)
    return (
      <Link className="link" to={`/deals/${a.deal_id}`}>
        {a.deal_name}
      </Link>
    );
  if (a.contact_id)
    return (
      <Link className="link" to={`/contacts/${a.contact_id}`}>
        {a.contact_name}
        {a.organization_name ? `, ${a.organization_name}` : ''}
      </Link>
    );
  return null;
}

function FollowUpItem({ a }: { a: Activity }) {
  const markDone = useMarkDone();
  const toast = useToast();
  const due = a.follow_up_date!;
  const state = followUpState(due, false);
  return (
    <li className="fu" data-testid="follow-up">
      <button
        type="button"
        role="checkbox"
        aria-checked={false}
        className="box"
        aria-label={`Mark done: ${a.description}`}
        disabled={markDone.isPending}
        onClick={async () => {
          try {
            await markDone.mutateAsync({ id: a.id, done: true });
            toast('Follow-up done.');
          } catch (e) {
            toast(e instanceof Error ? e.message : 'That didn’t save. Try again.', 'error');
          }
        }}
      />
      <div style={{ minWidth: 0 }}>
        <div className="t">{a.description}</div>
        <div className="o">
          <About a={a} />
        </div>
        <div className="due num">
          <Clock size={11} aria-hidden="true" />
          {state === 'overdue' ? `Due ${formatShortDate(due)}` : state === 'today' ? 'Today' : formatShortDate(due)}
        </div>
      </div>
    </li>
  );
}

function FollowUpColumn({
  title,
  items,
  overdue,
  limit,
  empty,
}: {
  title: string;
  items: Activity[];
  overdue?: boolean;
  limit?: number;
  empty: string;
}) {
  const shown = limit ? items.slice(0, limit) : items;
  return (
    <div className={`fcol${overdue ? ' over' : ''}`} aria-label={title} role="group">
      <h3>
        {title} <span className="n num">{items.length}</span>
      </h3>
      {shown.length ? (
        <ul>
          {shown.map((a) => (
            <FollowUpItem key={a.id} a={a} />
          ))}
        </ul>
      ) : (
        <p className="fempty serif">{empty}</p>
      )}
      {limit && items.length > limit && <p className="hint">and {items.length - limit} more</p>}
    </div>
  );
}

function FollowUps() {
  const query = useFollowUps();
  const [all, setAll] = useState(false);
  const f = query.data;
  return (
    <section className="panel card" aria-labelledby="fu-title" style={{ marginBottom: 20 }}>
      <div className="card-head">
        <div>
          <h2 id="fu-title">Follow-ups</h2>
          <div className="sub">Tick one to mark it done</div>
        </div>
        <button type="button" className="btn" onClick={() => setAll(true)}>
          <CalendarDays size={16} aria-hidden="true" />
          All follow-ups
        </button>
      </div>
      {f ? (
        <div className="fus">
          <FollowUpColumn title="Overdue" items={f.overdue} overdue empty="Nothing overdue." />
          <FollowUpColumn title="Today" items={f.today} empty="Nothing due today." />
          <FollowUpColumn title="Next 7 days" items={f.next_7_days} limit={4} empty="Nothing in the next week." />
        </div>
      ) : (
        <div className="loading">Loading…</div>
      )}
      <SidePanel open={all} title="All follow-ups" onClose={() => setAll(false)}>
        {f && (
          <div className="stack fu-all">
            <FollowUpColumn title="Overdue" items={f.overdue} overdue empty="Nothing overdue." />
            <FollowUpColumn title="Today" items={f.today} empty="Nothing due today." />
            <FollowUpColumn title="Next 7 days" items={f.next_7_days} empty="Nothing in the next week." />
            <FollowUpColumn title="Later" items={f.later} empty="Nothing later." />
          </div>
        )}
      </SidePanel>
    </section>
  );
}

const TYPE_ICON = { Note: FileText, Call: Phone, Email: Mail, stage_change: ArrowRight };

function RecentEntry({ a }: { a: Activity }) {
  const [day, time] = formatWhenParts(a.occurred_at);
  const Icon = TYPE_ICON[a.type];
  return (
    <li className="ev" data-testid="recent-activity">
      <span className="w num">
        {day}
        <br />
        {time}
      </span>
      <span className={`pt${a.type === 'stage_change' ? ' stage' : ''}`}>
        <Icon size={12} aria-label={a.type === 'stage_change' ? 'Stage change' : a.type} />
      </span>
      <div style={{ minWidth: 0 }}>
        <div className="t">{a.description}</div>
        <div className="o">
          <About a={a} />
        </div>
      </div>
    </li>
  );
}

export default function Dashboard() {
  const query = useDashboard();
  return (
    <main className="page dashboard">
      <h1 className="sr-only">Dashboard</h1>
      <LoadState query={query}>
        {(d) => (
          <>
            <Hero d={d} />
            <Tiles d={d} />
            <div className="two">
              <section className="panel card" aria-labelledby="funnel-title">
                <div className="card-head">
                  <div>
                    <h2 id="funnel-title">Sales funnel</h2>
                    <div className="sub">Value that reached each stage, all deals</div>
                  </div>
                  {d.won_share_of_entered !== null && (
                    <span className="legend">{d.won_share_of_entered}% of entered value won</span>
                  )}
                </div>
                <Funnel steps={d.funnel} />
              </section>
              <section className="panel card" aria-labelledby="wonlost-title">
                <div className="card-head">
                  <div>
                    <h2 id="wonlost-title">Won and lost value</h2>
                    <div className="sub">Per month, by close date</div>
                  </div>
                  <span className="legend">
                    <span>
                      <i className="dot" style={{ background: 'var(--sea-green)' }} />
                      Won {formatShortMoney(d.revenue_won_12m)}
                    </span>
                    <span>
                      <i className="dot" style={{ background: 'var(--neutral)' }} />
                      Lost {formatShortMoney(d.value_lost_12m)}
                    </span>
                  </span>
                </div>
                <div data-testid="won-lost-bars">
                  <WonLostBars months={d.months} />
                </div>
              </section>
            </div>
            <FollowUps />
            <section className="panel card" aria-labelledby="recent-title">
              <div className="card-head">
                <div>
                  <h2 id="recent-title">Recent activity</h2>
                  <div className="sub">Latest 10 across all contacts and deals</div>
                </div>
              </div>
              {d.recent_activity.length ? (
                <div className="tl2">
                  <ul>
                    {d.recent_activity.slice(0, 5).map((a) => (
                      <RecentEntry key={a.id} a={a} />
                    ))}
                  </ul>
                  <ul>
                    {d.recent_activity.slice(5).map((a) => (
                      <RecentEntry key={a.id} a={a} />
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="muted">Nothing has happened yet.</p>
              )}
            </section>
          </>
        )}
      </LoadState>
    </main>
  );
}
