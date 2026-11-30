import { Plus } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useContacts, useDeals, useOrganization } from '../api/hooks';
import { LateTag, Money, NoneText, StageTag, StatusTag } from '../components/Tags';
import { useUi } from '../components/UiProvider';
import { formatShortDate } from '../lib/dates';
import { DetailRow, RecordHeader, RecordState, TimelinePanel } from './RecordParts';

export default function OrganizationPage() {
  const id = Number(useParams().id);
  const query = useOrganization(id);
  const contacts = useContacts();
  const deals = useDeals();
  const ui = useUi();
  const navigate = useNavigate();

  return (
    <RecordState query={query} noun="organization" listTo="/organizations">
      {(org) => {
        const itsContacts = (contacts.data ?? []).filter((c) => c.organization_id === id);
        const itsDeals = (deals.data ?? []).filter((d) => d.organization_id === id);
        return (
          <main className="page">
            <RecordHeader
              crumb="Organizations"
              crumbTo="/organizations"
              title={org.name}
              noun="organization"
              meta={<span className="muted">{[org.industry, org.website].filter(Boolean).join(' · ')}</span>}
              onEdit={() => ui.openForm({ kind: 'organization', record: org })}
              onDelete={() =>
                ui.confirmDelete({
                  kind: 'organizations',
                  id,
                  name: org.name,
                  onDeleted: () => navigate('/organizations'),
                })
              }
            />
            <div className="record-grid">
              <div className="stack">
                <section className="panel card">
                  <div className="figure-row" style={{ marginBottom: 18 }}>
                    <div className="figure">
                      <div className="l">Open value</div>
                      <div className="v">
                        <Money value={org.open_value} />
                      </div>
                    </div>
                    <div className="figure">
                      <div className="l">Open deals</div>
                      <div className="v num">{org.open_deal_count}</div>
                    </div>
                    <div className="figure">
                      <div className="l">Contacts</div>
                      <div className="v num">{org.contact_count}</div>
                    </div>
                  </div>
                  <dl className="details">
                    <DetailRow label="Industry">{org.industry ?? <NoneText>Not set</NoneText>}</DetailRow>
                    <DetailRow label="Website">{org.website ?? <NoneText>Not set</NoneText>}</DetailRow>
                    <DetailRow label="Notes">{org.notes ?? <NoneText>No notes</NoneText>}</DetailRow>
                  </dl>
                </section>
                <section className="panel card" aria-labelledby="org-contacts">
                  <div className="card-head">
                    <h2 id="org-contacts">Contacts</h2>
                    <button
                      type="button"
                      className="btn small"
                      onClick={() => ui.openForm({ kind: 'contact', defaults: { organization_id: id } })}
                    >
                      <Plus size={14} aria-hidden="true" />
                      Add contact
                    </button>
                  </div>
                  {itsContacts.length ? (
                    <ul className="linked-list">
                      {itsContacts.map((c) => (
                        <li key={c.id}>
                          <span>
                            <Link className="link" to={`/contacts/${c.id}`}>
                              {c.name}
                            </Link>
                            {c.job_title && <div className="hint">{c.job_title}</div>}
                          </span>
                          <StatusTag status={c.status} />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="muted">No contacts yet.</p>
                  )}
                </section>
                <section className="panel card" aria-labelledby="org-deals">
                  <div className="card-head">
                    <h2 id="org-deals">Deals</h2>
                    <button
                      type="button"
                      className="btn small"
                      onClick={() => ui.openForm({ kind: 'deal', defaults: { organization_id: id } })}
                    >
                      <Plus size={14} aria-hidden="true" />
                      Add deal
                    </button>
                  </div>
                  {itsDeals.length ? (
                    <ul className="linked-list">
                      {itsDeals.map((d) => (
                        <li key={d.id}>
                          <span style={{ minWidth: 0 }}>
                            <Link className="link" to={`/deals/${d.id}`}>
                              {d.name}
                            </Link>
                            <div
                              className="hint"
                              style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 2 }}
                            >
                              <Money value={d.value} />
                              {d.close_date && <span className="num">· {formatShortDate(d.close_date)}</span>}
                              {d.is_late && <LateTag />}
                            </div>
                          </span>
                          <StageTag stage={d.stage} />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="muted">No deals yet.</p>
                  )}
                </section>
              </div>
              <TimelinePanel kind="organizations" owner={{ kind: 'organization', id }} />
            </div>
          </main>
        );
      }}
    </RecordState>
  );
}
