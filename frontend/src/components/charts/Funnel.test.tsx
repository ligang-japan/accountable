import { render, screen } from '@testing-library/react';
import Funnel, { movedOn, type FunnelStep } from './Funnel';

const steps: FunnelStep[] = [
  { stage: 'New', value: 2_000_000 },
  { stage: 'Qualified', value: 1_800_000 },
  { stage: 'Proposal', value: 1_200_000 },
  { stage: 'Negotiation', value: 900_000 },
  { stage: 'Won', value: 600_000 },
];

describe('Funnel', () => {
  it('draws five segments in stage order', () => {
    render(<Funnel steps={steps} />);
    const segments = screen.getAllByTestId('funnel-segment');
    expect(segments.map((s) => s.getAttribute('data-stage'))).toEqual([
      'New',
      'Qualified',
      'Proposal',
      'Negotiation',
      'Won',
    ]);
    expect(screen.getByText('$2,000,000')).toBeInTheDocument();
    expect(screen.getByText('$600,000')).toBeInTheDocument();
  });

  it('makes each segment as wide as its value', () => {
    render(<Funnel steps={steps} />);
    const widths = screen.getAllByTestId('funnel-segment').map((s) => Number(s.getAttribute('data-width')));
    steps.forEach((s, i) => expect(widths[i] / widths[0]).toBeCloseTo(s.value / steps[0].value, 3));
  });

  it('shows the share that moved on between segments', () => {
    expect(movedOn(steps)).toEqual([null, 90, 67, 75, 67]);
    render(<Funnel steps={steps} />);
    const chips = screen.getAllByTestId('funnel-moved-on');
    expect(chips).toHaveLength(4);
    expect(chips[0]).toHaveTextContent('90% moved on');
    expect(chips[3]).toHaveTextContent('67% moved on');
  });

  it('says so when nothing has entered the pipeline', () => {
    render(<Funnel steps={steps.map((s) => ({ ...s, value: 0 }))} />);
    expect(screen.getByText('No deals have entered the pipeline yet.')).toBeInTheDocument();
  });
});
