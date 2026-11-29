import type { ActivityType, ContactStatus, Stage } from '../lib/stages';

interface Stamped {
  id: number;
  created_at: string;
  updated_at: string;
}

export interface Organization extends Stamped {
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
  contact_count: number;
  open_deal_count: number;
  open_value: number;
}

export interface Contact extends Stamped {
  name: string;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  organization_id: number | null;
  organization_name: string | null;
  status: ContactStatus;
}

export interface Deal extends Stamped {
  name: string;
  organization_id: number | null;
  organization_name: string | null;
  contact_id: number | null;
  contact_name: string | null;
  stage: Stage;
  value: number;
  probability: number;
  close_date: string | null;
  position: number;
  expected_revenue: number;
  is_late: boolean;
}

export interface Activity extends Stamped {
  type: ActivityType | 'stage_change';
  contact_id: number | null;
  contact_name: string | null;
  deal_id: number | null;
  deal_name: string | null;
  organization_id: number | null;
  organization_name: string | null;
  description: string;
  occurred_at: string;
  follow_up_date: string | null;
  done: boolean;
  from_stage: Stage | null;
  to_stage: Stage | null;
}

export interface FollowUps {
  overdue: Activity[];
  today: Activity[];
  next_7_days: Activity[];
  later: Activity[];
}

export interface OrganizationImpact {
  name: string;
  contacts: number;
  deals: number;
}
export interface ContactImpact {
  name: string;
  deals: number;
  activities: number;
}
export interface DealImpact {
  name: string;
  activities: number;
  stage_changes: number;
}

export interface MonthFigure {
  month: string; // "YYYY-MM"
  revenue_won: number;
  deals_won: number;
  value_lost: number;
  deals_lost: number;
}

export interface Dashboard {
  today: string;
  greeting_fact: { kind: 'best_month' | 'date'; month_name?: string; date: string };
  revenue_won_12m: number;
  revenue_won_this_month: number;
  revenue_won_last_month: number;
  revenue_change_pct: number | null;
  deals_won_this_month: number;
  deals_won_last_month: number;
  value_lost_12m: number;
  months: MonthFigure[];
  open_value: number;
  open_count: number;
  late_count: number;
  expected_revenue: number;
  open_by_stage: { stage: Stage; value: number; count: number; expected: number }[];
  funnel: { stage: Stage; value: number; count: number }[];
  won_share_of_entered: number | null;
  follow_up_counts: { overdue: number; today: number; next_7_days: number; later: number };
  recent_activity: Activity[];
}
