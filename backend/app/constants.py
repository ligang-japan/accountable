"""Stages, probabilities, activity types and contact statuses (spec R2, R3.1)."""

STAGES = ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]
OPEN_STAGES = ["New", "Qualified", "Proposal", "Negotiation"]
CLOSED_STAGES = ["Won", "Lost"]
FUNNEL_STAGES = ["New", "Qualified", "Proposal", "Negotiation", "Won"]

USUAL_PROBABILITY = {
    "New": 10,
    "Qualified": 25,
    "Proposal": 50,
    "Negotiation": 75,
    "Won": 100,
    "Lost": 0,
}

ACTIVITY_TYPES = ["Note", "Call", "Email"]
STAGE_CHANGE = "stage_change"
ALL_ACTIVITY_TYPES = ACTIVITY_TYPES + [STAGE_CHANGE]

CONTACT_STATUSES = ["Lead", "Qualified", "Customer"]
