"""Sample data for a business that sells B2B software (spec, Sample data).

A fixed random seed keeps names and amounts the same on every run; dates are
relative to the day the data is written (concern 14). Every deal gets a
stage-change history that ends in its current stage, so the funnel works from
the first start (concern 5).

Run `python -m backend.app.seed` (or `npm run seed`) to delete all data and
write the sample data again. It deletes rows inside one transaction rather than
the file, so it is safe while the app is running (R1.4).
"""

import os
import random
import sys
from datetime import date, datetime, time, timedelta

from sqlalchemy import Connection, delete, insert, update

from .config import DEFAULT_DB, db_path
from .constants import OPEN_STAGES, USUAL_PROBABILITY
from .dates import local_today, now as local_now
from .db import activities, contacts, create_schema, deals, get_engine, organizations

SEED = 20261129

ORGANIZATIONS = [
    ("Larkspur Retail", "Retail", "larkspurretail.com"),
    ("Ostrander Manufacturing", "Manufacturing", "ostrander-mfg.com"),
    ("Halcyon Freight", "Logistics", "halcyonfreight.com"),
    ("Bluefin Capital", "Financial services", "bluefincapital.com"),
    ("Redwick Haulage", "Logistics", "redwickhaulage.co"),
    ("Tidewell Health", "Healthcare", "tidewellhealth.org"),
    ("Juniper Credit Union", "Financial services", "junipercu.org"),
    ("Meridian Legal", "Legal", "meridianlegal.com"),
    ("Solano Tools", "Manufacturing", "solanotools.com"),
    ("Copperfield Foods", "Retail", "copperfieldfoods.com"),
    ("Ironbridge Construction", "Construction", "ironbridgebuild.com"),
    ("Kestrel Logistics", "Logistics", "kestrel-logistics.com"),
    ("Pinecrest Academy", "Education", "pinecrestacademy.edu"),
    ("Brightwater Clinics", "Healthcare", "brightwaterclinics.com"),
    ("Ashgrove Partners", "Legal", "ashgrovepartners.com"),
]

ORG_NOTES = [
    "Buys through a yearly budget cycle that closes in March.",
    "Prefers calls to email. Decisions go through the operations director.",
    "Long-standing customer; renewals have been smooth.",
    "Security review needed before any new contract.",
    "",
]

FIRST = [
    "Dana", "Marcus", "Priya", "Arjun", "Greta", "Tom", "Leah", "Owen", "Nina", "Sam",
    "Elena", "Jonah", "Maya", "Victor", "Hannah", "Felix", "Isla", "Ravi", "Clara", "Ben",
    "Sofia", "Luke", "Amara", "Theo", "Zoe", "Daniel", "Ines", "Kofi", "Ruth", "Hugo",
    "Freya", "Mateo", "Lena", "Pablo", "Yuki", "Grace", "Omar", "Erin", "Callum", "Mira",
]
LAST = [
    "Whitfield", "Lee", "Raman", "Mehta", "Holm", "Brennan", "Okafor", "Price", "Kowalski", "Reyes",
    "Novak", "Fischer", "Patel", "Sandoval", "Moreau", "Larsen", "Grant", "Iyer", "Duarte", "Shah",
    "Costa", "Byrne", "Nwosu", "Hale", "Lindqvist", "Park", "Ferreira", "Mensah", "Adler", "Blanc",
    "Murray", "Ortiz", "Vogel", "Ruiz", "Tanaka", "Ellis", "Haddad", "Quinn", "Fraser", "Bose",
]
TITLES = [
    "Operations Director", "Head of IT", "CFO", "Procurement Manager", "IT Manager",
    "Chief Operating Officer", "Finance Manager", "Project Lead", "Systems Analyst",
    "VP Sales", "Office Manager", "Head of Logistics", "Practice Manager", "CTO",
]
STATUSES = ["Lead"] * 14 + ["Qualified"] * 12 + ["Customer"] * 14

# (organization index, product, stage, extra) — extra: "late" or a hand-set probability
DEALS = [
    (0, "Store ops suite", "New", None),
    (4, "Driver app", "New", None),
    (6, "Member CRM", "New", None),
    (8, "Inventory sync", "New", None),
    (11, "Route planning pilot", "New", None),
    (12, "Staff scheduling", "New", None),
    (1, "MES integration", "Qualified", None),
    (5, "Patient intake", "Qualified", None),
    (3, "Compliance reporting", "Qualified", None),
    (9, "Supplier portal", "Qualified", "late"),
    (14, "Matter tracking", "Qualified", None),
    (2, "Fleet tracking rollout", "Proposal", None),
    (0, "Loyalty analytics", "Proposal", None),
    (7, "Document workflow", "Proposal", None),
    (10, "Site reporting", "Proposal", "late"),
    (13, "Scheduling upgrade", "Proposal", 60),
    (3, "Risk dashboard", "Negotiation", 90),
    (5, "Telehealth add-on", "Negotiation", "late"),
    (1, "Quality module", "Negotiation", None),
    (6, "Loan origination", "Negotiation", "late"),
    (11, "Dispatch console", "Won", None),
    (7, "Billing sync", "Won", None),
    (2, "Yard management", "Won", None),
    (13, "Records migration", "Won", None),
    (8, "Field service", "Won", None),
    (12, "Learning portal", "Won", None),
    (10, "Bid management", "Won", None),
    (9, "Demand forecasting", "Won", None),
    (14, "Client portal", "Won", None),
    (4, "Fuel analytics", "Won", None),
    (6, "Member app", "Won", None),
    (0, "POS integration", "Won", None),
    (5, "Lab results feed", "Won", None),
    (1, "Shop floor tablets", "Won", None),
    (4, "Telematics", "Lost", None),
    (9, "ERP connector", "Lost", None),
    (12, "Library system", "Lost", None),
    (1, "Maintenance app", "Lost", None),
    (7, "E-discovery", "Lost", None),
    (11, "Warehouse scanning", "Lost", None),
]
# Months ago each Won / Lost deal closed, in DEALS order. More recent months
# carry more and bigger wins, so the revenue line rises.
WON_MONTHS = [0, 0, 1, 1, 2, 2, 3, 4, 5, 6, 7, 8, 9, 11]
LOST_MONTHS = [0, 1, 3, 5, 7, 10]

NOTES = [
    "Budget confirmed for next quarter.",
    "Asked for a reference customer in the same industry.",
    "Wants the rollout split into two phases.",
    "Security questionnaire received.",
    "Shared the implementation timeline.",
    "Decision moved to the next board meeting.",
    "Prefers annual billing.",
    "Champion is keen; finance still to sign off.",
]
CALLS = [
    "Intro call, interested in route planning",
    "Call about revised pricing",
    "Discovery call with the operations team",
    "Check-in call, happy with progress",
    "Call to walk through the contract redlines",
    "Demo for the wider team",
    "Call with finance about payment terms",
    "Quick call to confirm next steps",
]
EMAILS = [
    "Sent proposal and pricing sheet",
    "Answered questions on data residency",
    "Sent the case study they asked for",
    "Followed up on the trial",
    "Sent meeting notes and next steps",
    "Shared the security documentation",
    "Sent the renewal quote",
    "Emailed the onboarding checklist",
]
FOLLOW_UP_TEXT = [
    "Call {first} about revised pricing",
    "Send security questionnaire answers",
    "Chase the signed order form",
    "Check in after the trial",
    "Finish the proposal deck",
    "Send {first} the retail case study",
    "Discovery call with plant manager",
    "Confirm demo time",
    "Walk through the contract redlines",
    "Prepare pricing options",
    "Book the kickoff meeting",
    "Send the renewal reminder",
    "Share onboarding plan with {first}",
    "Follow up on reference call",
    "Review usage report with {first}",
]
# Days from seed day for each follow-up, and whether it is done.
FOLLOW_UPS = [
    (-6, False), (-4, False), (-2, False), (-1, False),  # overdue
    (0, False), (0, False),  # due today
    (1, False), (2, False), (3, False), (5, False), (7, False),  # next 7 days
    (12, False), (21, False),  # later
    (-3, True), (-9, True),  # already done
]


def _month_start(d: date, months_back: int) -> date:
    y, m = d.year, d.month - months_back
    while m <= 0:
        m += 12
        y -= 1
    return date(y, m, 1)


def _at(d: date, rng: random.Random) -> datetime:
    return datetime.combine(d, time(rng.randint(8, 17), rng.choice([0, 5, 15, 20, 30, 40, 45, 50])))


def wipe(conn: Connection) -> None:
    for table in (activities, deals, contacts, organizations):
        conn.execute(delete(table))


def seed(conn: Connection, today: date | None = None, now: datetime | None = None) -> None:
    """Delete all data and write the sample data, inside the caller's transaction."""
    today = today or local_today()
    now = now or local_now()
    if now.date() != today:
        now = datetime.combine(today, time(12, 0))
    rng = random.Random(SEED)

    def clamp(dt: datetime) -> datetime:
        return min(dt, now - timedelta(minutes=1))

    wipe(conn)

    # Organizations
    org_ids = []
    for i, (name, industry, website) in enumerate(ORGANIZATIONS):
        created = datetime.combine(today - timedelta(days=330 + rng.randint(0, 60)), time(9, 0))
        org_ids.append(
            conn.execute(
                insert(organizations).values(
                    name=name,
                    industry=industry,
                    website=website,
                    notes=ORG_NOTES[i % len(ORG_NOTES)] or None,
                    created_at=created,
                    updated_at=created,
                )
            ).inserted_primary_key[0]
        )

    # Contacts: 37 spread over the organizations, 3 with none
    statuses = STATUSES[:]
    rng.shuffle(statuses)
    contact_rows = []  # (id, first name, org index or None)
    for i in range(40):
        org_index = i % 15 if i < 37 else None
        first, last = FIRST[i], LAST[i]
        domain = ORGANIZATIONS[org_index][2] if org_index is not None else "gmail.com"
        created = datetime.combine(today - timedelta(days=20 + rng.randint(0, 320)), time(10, 0))
        cid = conn.execute(
            insert(contacts).values(
                name=f"{first} {last}",
                email=f"{first.lower()}.{last.lower()}@{domain}",
                phone=f"+1 555 {rng.randint(100, 999)} {rng.randint(1000, 9999)}",
                job_title=rng.choice(TITLES),
                organization_id=org_ids[org_index] if org_index is not None else None,
                status=statuses[i],
                created_at=created,
                updated_at=created,
            )
        ).inserted_primary_key[0]
        contact_rows.append((cid, first, org_index))

    contacts_by_org: dict[int, list[tuple[int, str]]] = {}
    for cid, first, org_index in contact_rows:
        if org_index is not None:
            contacts_by_org.setdefault(org_index, []).append((cid, first))

    # Deals
    won_values = sorted(rng.randrange(20_000, 150_001, 1_000) for _ in WON_MONTHS)
    won_i = lost_i = 0
    deal_rows = []  # (id, contact first name or None, start datetime, end datetime)
    stage_changes = []
    positions: dict[str, int] = {}
    late_offsets = iter([20, 14, 9, 2])
    open_rows = []
    for org_index, product, stage, extra in DEALS:
        org_name = ORGANIZATIONS[org_index][0]
        name = f"{org_name.split()[0]} – {product}"
        people = contacts_by_org.get(org_index, [])
        pick = rng.random()
        contact = None if pick < 0.08 or not people else people[int(pick * 10) % len(people)]

        value = rng.randrange(5_000, 150_001, 1_000)
        lag = rng.randint(30, 120)
        day = rng.randint(1, 28)
        skip = rng.random() < 0.2
        lost_from = rng.choice(["Qualified", "Proposal", "Negotiation"])

        if stage == "Won":
            months = WON_MONTHS[won_i]
            value = won_values[len(won_values) - 1 - won_i]
            won_i += 1
            close = min(_month_start(today, months) + timedelta(days=day - 1), today)
        elif stage == "Lost":
            months = LOST_MONTHS[lost_i]
            lost_i += 1
            close = min(_month_start(today, months) + timedelta(days=day - 1), today)
        elif extra == "late":
            close = today - timedelta(days=next(late_offsets))
        else:
            close = today + timedelta(days=5 + (lag * 115) // 120)

        probability = extra if isinstance(extra, int) else USUAL_PROBABILITY[stage]

        # Stage history: New → … → current stage, sometimes skipping Qualified.
        if stage in OPEN_STAGES:
            path = OPEN_STAGES[: OPEN_STAGES.index(stage) + 1]
        elif stage == "Won":
            path = OPEN_STAGES + ["Won"]
        else:
            path = OPEN_STAGES[: OPEN_STAGES.index(lost_from) + 1] + ["Lost"]
        if skip and len(path) > 2 and path[1] == "Qualified":
            path = [path[0]] + path[2:]

        if stage in ("Won", "Lost"):
            end = clamp(_at(close, rng))
        else:
            end = clamp(_at(min(today - timedelta(days=1 + lag % 9), close), rng))
        start = end - timedelta(days=lag)
        positions[stage] = positions.get(stage, 0) + 1

        did = conn.execute(
            insert(deals).values(
                name=name,
                organization_id=org_ids[org_index],
                contact_id=contact[0] if contact else None,
                stage=stage,
                value=value,
                probability=probability,
                close_date=close,
                position=0.0,
                created_at=start,
                updated_at=end,
            )
        ).inserted_primary_key[0]
        deal_rows.append((did, contact[1] if contact else None, start, end))
        if stage in OPEN_STAGES:
            open_rows.append((did, stage, close))
        else:
            open_rows.append((did, stage, None))

        steps = len(path) - 1
        for k in range(1, len(path)):
            when = start + (end - start) * k / steps
            stage_changes.append(
                dict(
                    type="stage_change",
                    deal_id=did,
                    description=f"Moved from {path[k - 1]} to {path[k]}",
                    occurred_at=when.replace(microsecond=0),
                    from_stage=path[k - 1],
                    to_stage=path[k],
                    done=False,
                    created_at=when.replace(microsecond=0),
                    updated_at=when.replace(microsecond=0),
                )
            )

    # Card order: open columns by close date; Won and Lost most recent first.
    for stage in ("New", "Qualified", "Proposal", "Negotiation"):
        rows = sorted((r for r in open_rows if r[1] == stage), key=lambda r: r[2])
        for pos, (did, _, _) in enumerate(rows, start=1):
            conn.execute(update(deals).where(deals.c.id == did).values(position=float(pos)))
    closed = [(r[0], r[1]) for r in open_rows if r[1] in ("Won", "Lost")]
    by_id_end = {d[0]: d[3] for d in deal_rows}
    for stage in ("Won", "Lost"):
        rows = sorted((r for r in closed if r[1] == stage), key=lambda r: by_id_end[r[0]], reverse=True)
        for pos, (did, _) in enumerate(rows, start=1):
            conn.execute(update(deals).where(deals.c.id == did).values(position=float(pos)))

    conn.execute(insert(activities), stage_changes)

    # Notes, calls and emails
    regular = []
    for i in range(110):
        kind = ["Note", "Call", "Email"][i % 3]
        text = rng.choice({"Note": NOTES, "Call": CALLS, "Email": EMAILS}[kind])
        on_deal = rng.random() < 0.6
        days_ago = int(360 * rng.random() ** 2)
        minutes = rng.randint(0, 9 * 60)
        deal = rng.choice(deal_rows)
        person = rng.choice(contact_rows)
        if i < 3:  # a few from today, so recent activity looks alive
            when = now - timedelta(minutes=20 + 70 * i)
        else:
            when = datetime.combine(today - timedelta(days=days_ago + 1), time(8, 30)) + timedelta(minutes=minutes)
        if on_deal:
            did, _, start, end = deal
            if i >= 3:
                when = min(max(when, start + timedelta(hours=2)), end)
            link = dict(deal_id=did, contact_id=None)
        else:
            link = dict(contact_id=person[0], deal_id=None)
        when = clamp(when).replace(second=0, microsecond=0)
        regular.append(
            dict(type=kind, description=text, occurred_at=when, done=False, created_at=when, updated_at=when, **link)
        )

    # Follow-ups: 4 overdue, 2 today, 5 in the next 7 days, 2 later, 2 done
    open_deals = [d for d, (_, _, stage, _) in zip(deal_rows, DEALS) if stage in OPEN_STAGES]
    for i, (offset, done) in enumerate(FOLLOW_UPS):
        due = today + timedelta(days=offset)
        # Logged a few days before it was due, and never later than yesterday.
        logged = min(due - timedelta(days=3 + i % 4), today - timedelta(days=1 + i % 3))
        when = clamp(datetime.combine(logged, time(9 + i % 8, 15)))
        if i % 3 == 2:
            person = contact_rows[(i * 7) % 40]
            link = dict(contact_id=person[0], deal_id=None)
            first = person[1]
        else:
            did, first, _, _ = open_deals[(i * 3) % len(open_deals)]
            link = dict(deal_id=did, contact_id=None)
            first = first or "the team"
        kind = ["Call", "Email", "Note"][i % 3]
        regular.append(
            dict(
                type=kind,
                description=FOLLOW_UP_TEXT[i].format(first=first),
                occurred_at=when,
                follow_up_date=due,
                done=done,
                created_at=when,
                updated_at=when,
                **link,
            )
        )

    for row in regular:
        row.setdefault("follow_up_date", None)
    conn.execute(insert(activities), regular)


def main() -> None:
    path = db_path()
    if path == DEFAULT_DB and (os.environ.get("NODE_ENV") == "test" or "pytest" in sys.modules):
        sys.exit("Refusing to reseed your own data from a test run. Set ACCOUNTABLE_DB to a test database.")
    engine = get_engine()
    create_schema(engine)
    with engine.begin() as conn:
        seed(conn)
    print(f"Sample data written to {path}")


if __name__ == "__main__":
    main()
