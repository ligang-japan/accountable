import { STAGE_COLOR, STATUS_COLOR, type ContactStatus, type Stage } from '../lib/stages';
import { formatMoney } from '../lib/money';

export function StageTag({ stage }: { stage: Stage }) {
  const c = STAGE_COLOR[stage];
  return (
    <span className="tag" style={{ background: c.soft, color: c.text }}>
      <i className="dot" style={{ background: c.fill }} aria-hidden="true" />
      {stage}
    </span>
  );
}

export function StatusTag({ status }: { status: ContactStatus }) {
  const c = STATUS_COLOR[status];
  return (
    <span className="tag" style={{ background: c.soft, color: c.text }}>
      <i className="dot" style={{ background: c.fill }} aria-hidden="true" />
      {status}
    </span>
  );
}

export function LateTag() {
  return <span className="tag late">Late</span>;
}

export function Money({ value }: { value: number }) {
  return <span className="num">{formatMoney(value)}</span>;
}

export function NoneText({ children }: { children: string }) {
  return <span className="none-text">{children}</span>;
}
