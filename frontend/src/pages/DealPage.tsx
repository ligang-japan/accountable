import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDeal } from '../api/hooks';
import { LateTag, Money, NoneText, StageTag } from '../components/Tags';
import { useUi } from '../components/UiProvider';
import { formatDate } from '../lib/dates';
import { isOpen } from '../lib/stages';
import { DetailRow, RecordHeader, RecordState, TimelinePanel } from './RecordParts';

export default function DealPage() {
  const id = Number(useParams().id);
  const query = useDeal(id);
  const ui = useUi();
  const navigate = useNavigate();

  return (
    <RecordState query={query} noun="deal" listTo="/deals">
      {(deal) => (
        <main className="page">
          <RecordHeader
            crumb="Deals"
            crumbTo="/deals"
            title={deal.name}
            noun="deal"
            meta={
              <>
                <StageTag stage={deal.stage} />
                {deal.is_late && <LateTag />}
              </>
            }
            onEdit={() => ui.openForm({ kind: 'deal', record: deal })}
            onDelete={() =>
              ui.confirmDelete({ kind: 'deals', id, name: deal.name, onDeleted: () => navigate('/deals') })
            }
          />
          <div className="record-grid">
            <section className="panel card">
              <div className="figure-row" style={{ gridTemplateColumns: '1fr 1fr', marginBottom: 12 }}>
                <div className="figure">
                  <div className="l">Value</div>
                  <div className="v">
                    <Money value={deal.value} />
                  </div>
                </div>
                <div className="figure">
                  <div className="l">Probability</div>
                  <div className="v num" data-testid="deal-probability">
                    {deal.probability}%
                  </div>
                </div>
              </div>
              <div className="figure" style={{ marginBottom: 18 }}>
                <div className="l">
                  Expected revenue{isOpen(deal.stage) ? '' : ' (closed deals don’t count toward the pipeline)'}
                </div>
                <div className="v">
                  <Money value={deal.expected_revenue} />
                </div>
              </div>
              <dl className="details">
                <DetailRow label="Stage">{deal.stage}</DetailRow>
                <DetailRow label="Organization">
                  {deal.organization_id ? (
                    <Link className="link" to={`/organizations/${deal.organization_id}`}>
                      {deal.organization_name}
                    </Link>
                  ) : (
                    <NoneText>No organization</NoneText>
                  )}
                </DetailRow>
                <DetailRow label="Main contact">
                  {deal.contact_id ? (
                    <Link className="link" to={`/contacts/${deal.contact_id}`}>
                      {deal.contact_name}
                    </Link>
                  ) : (
                    <NoneText>No contact</NoneText>
                  )}
                </DetailRow>
                <DetailRow label={isOpen(deal.stage) ? 'Expected close date' : 'Close date'}>
                  <span
                    data-testid="deal-close-date"
                    className="num"
                    style={deal.is_late ? { color: 'var(--raspberry-text)' } : undefined}
                  >
                    {deal.close_date ? formatDate(deal.close_date) : <NoneText>Not set</NoneText>}
                  </span>
                </DetailRow>
              </dl>
            </section>
            <TimelinePanel
              kind="deals"
              owner={{ kind: 'deal', id }}
              onLog={() => ui.openForm({ kind: 'activity', link: { deal_id: id } })}
            />
          </div>
        </main>
      )}
    </RecordState>
  );
}
