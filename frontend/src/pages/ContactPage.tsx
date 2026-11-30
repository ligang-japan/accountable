import { Plus } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useContact, useDeals } from '../api/hooks';
import { LateTag, Money, NoneText, StageTag, StatusTag } from '../components/Tags';
import { useUi } from '../components/UiProvider';
import { formatShortDate } from '../lib/dates';
import { DetailRow, RecordHeader, RecordState, TimelinePanel } from './RecordParts';

export default function ContactPage() {
  const id = Number(useParams().id);
  const query = useContact(id);
  const deals = useDeals();
  const ui = useUi();
  const navigate = useNavigate();

  return (
    <RecordState query={query} noun="contact" listTo="/contacts">
      {(contact) => {
        const theirDeals = (deals.data ?? []).filter((d) => d.contact_id === id);
        return (
          <main className="page">
            <RecordHeader
              crumb="Contacts"
              crumbTo="/contacts"
              title={contact.name}
              noun="contact"
              meta={
                <>
                  <StatusTag status={contact.status} />
                  {contact.job_title && <span className="muted">{contact.job_title}</span>}
                </>
              }
              onEdit={() => ui.openForm({ kind: 'contact', record: contact })}
              onDelete={() =>
                ui.confirmDelete({ kind: 'contacts', id, name: contact.name, onDeleted: () => navigate('/contacts') })
              }
            />
            <div className="record-grid">
              <div className="stack">
                <section className="panel card">
                  <dl className="details">
                    <DetailRow label="Organization">
                      {contact.organization_id ? (
                        <Link className="link" to={`/organizations/${contact.organization_id}`}>
                          {contact.organization_name}
                        </Link>
                      ) : (
                        <NoneText>No organization</NoneText>
                      )}
                    </DetailRow>
                    <DetailRow label="Status">{contact.status}</DetailRow>
                    <DetailRow label="Job title">{contact.job_title ?? <NoneText>Not set</NoneText>}</DetailRow>
                    <DetailRow label="Email">{contact.email ?? <NoneText>Not set</NoneText>}</DetailRow>
                    <DetailRow label="Phone">{contact.phone ?? <NoneText>Not set</NoneText>}</DetailRow>
                  </dl>
                </section>
                <section className="panel card" aria-labelledby="contact-deals">
                  <div className="card-head">
                    <div>
                      <h2 id="contact-deals">Deals</h2>
                      <div className="sub">Where they are the main contact</div>
                    </div>
                    <button
                      type="button"
                      className="btn small"
                      onClick={() =>
                        ui.openForm({
                          kind: 'deal',
                          defaults: { organization_id: contact.organization_id, contact_id: id },
                        })
                      }
                    >
                      <Plus size={14} aria-hidden="true" />
                      Add deal
                    </button>
                  </div>
                  {theirDeals.length ? (
                    <ul className="linked-list">
                      {theirDeals.map((d) => (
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
              <TimelinePanel
                kind="contacts"
                owner={{ kind: 'contact', id }}
                onLog={() => ui.openForm({ kind: 'activity', link: { contact_id: id } })}
              />
            </div>
          </main>
        );
      }}
    </RecordState>
  );
}
