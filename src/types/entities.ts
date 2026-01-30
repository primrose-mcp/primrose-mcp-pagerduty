/**
 * PagerDuty Entity Types
 *
 * Type definitions for PagerDuty API entities.
 */

// =============================================================================
// Pagination
// =============================================================================

export interface PaginationParams {
  /** Number of items to return */
  limit?: number;
  /** Offset for pagination */
  offset?: number;
  /** Total count of items */
  total?: boolean;
}

export interface PaginatedResponse<T> {
  /** Array of items */
  items: T[];
  /** Number of items in this response */
  count: number;
  /** Total count (if available) */
  total?: number;
  /** Whether more items are available */
  hasMore: boolean;
  /** Offset for next page */
  nextOffset?: number;
}

// =============================================================================
// Common Types
// =============================================================================

export interface Reference {
  id: string;
  type: string;
  summary?: string;
  self?: string;
  html_url?: string;
}

export interface ContactMethod {
  id: string;
  type: string;
  summary?: string;
  self?: string;
  html_url?: string;
  label?: string;
  address?: string;
  country_code?: number;
  enabled?: boolean;
  blacklisted?: boolean;
}

export interface NotificationRule {
  id: string;
  type: string;
  start_delay_in_minutes: number;
  contact_method: Reference;
  urgency: 'high' | 'low';
}

// =============================================================================
// User
// =============================================================================

export interface User {
  id: string;
  type: string;
  summary?: string;
  self?: string;
  html_url?: string;
  name: string;
  email: string;
  time_zone?: string;
  color?: string;
  role?: string;
  avatar_url?: string;
  description?: string;
  invitation_sent?: boolean;
  job_title?: string;
  teams?: Reference[];
  contact_methods?: ContactMethod[];
  notification_rules?: NotificationRule[];
}

export interface UserCreateInput {
  name: string;
  email: string;
  role?: string;
  time_zone?: string;
  job_title?: string;
  description?: string;
  color?: string;
}

export interface UserUpdateInput {
  name?: string;
  email?: string;
  role?: string;
  time_zone?: string;
  job_title?: string;
  description?: string;
  color?: string;
}

// =============================================================================
// Service
// =============================================================================

export interface Service {
  id: string;
  type: string;
  summary?: string;
  self?: string;
  html_url?: string;
  name: string;
  description?: string;
  auto_resolve_timeout?: number | null;
  acknowledgement_timeout?: number | null;
  created_at?: string;
  status?: 'active' | 'warning' | 'critical' | 'maintenance' | 'disabled';
  escalation_policy?: Reference;
  teams?: Reference[];
  integrations?: Integration[];
  incident_urgency_rule?: IncidentUrgencyRule;
  support_hours?: SupportHours;
  alert_creation?: 'create_incidents' | 'create_alerts_and_incidents';
  alert_grouping?: string;
  alert_grouping_timeout?: number;
  alert_grouping_parameters?: AlertGroupingParameters;
}

export interface Integration {
  id: string;
  type: string;
  summary?: string;
  self?: string;
  html_url?: string;
  name?: string;
  integration_key?: string;
  integration_email?: string;
  vendor?: Reference;
}

export interface IncidentUrgencyRule {
  type: 'constant' | 'use_support_hours';
  urgency?: 'high' | 'low' | 'severity_based';
  during_support_hours?: { type: 'constant'; urgency: 'high' | 'low' };
  outside_support_hours?: { type: 'constant'; urgency: 'high' | 'low' };
}

export interface SupportHours {
  type: 'fixed_time_per_day';
  time_zone: string;
  start_time: string;
  end_time: string;
  days_of_week: number[];
}

export interface AlertGroupingParameters {
  type?: string;
  config?: {
    timeout?: number;
    aggregate?: string;
    fields?: string[];
  };
}

export interface ServiceCreateInput {
  name: string;
  description?: string;
  escalation_policy: { id: string; type: 'escalation_policy_reference' };
  auto_resolve_timeout?: number | null;
  acknowledgement_timeout?: number | null;
  alert_creation?: 'create_incidents' | 'create_alerts_and_incidents';
  incident_urgency_rule?: IncidentUrgencyRule;
  support_hours?: SupportHours;
}

export interface ServiceUpdateInput {
  name?: string;
  description?: string;
  escalation_policy?: { id: string; type: 'escalation_policy_reference' };
  auto_resolve_timeout?: number | null;
  acknowledgement_timeout?: number | null;
  status?: 'active' | 'disabled';
  alert_creation?: 'create_incidents' | 'create_alerts_and_incidents';
  incident_urgency_rule?: IncidentUrgencyRule;
}

// =============================================================================
// Incident
// =============================================================================

export interface Incident {
  id: string;
  type: string;
  summary?: string;
  self?: string;
  html_url?: string;
  incident_number?: number;
  title: string;
  description?: string;
  created_at?: string;
  updated_at?: string;
  status: 'triggered' | 'acknowledged' | 'resolved';
  incident_key?: string;
  service?: Reference;
  assignments?: Assignment[];
  assigned_via?: string;
  last_status_change_at?: string;
  last_status_change_by?: Reference;
  escalation_policy?: Reference;
  teams?: Reference[];
  priority?: Priority;
  urgency?: 'high' | 'low';
  resolve_reason?: ResolveReason;
  alert_counts?: { all: number; triggered: number; resolved: number };
  pending_actions?: PendingAction[];
  is_mergeable?: boolean;
  conference_bridge?: ConferenceBridge;
  body?: IncidentBody;
  first_trigger_log_entry?: Reference;
  acknowledgements?: Acknowledgement[];
}

export interface Assignment {
  at: string;
  assignee: Reference;
}

export interface Priority {
  id: string;
  type: string;
  summary?: string;
  self?: string;
  name?: string;
  description?: string;
  color?: string;
  order?: number;
}

export interface ResolveReason {
  type: string;
  incident?: Reference;
}

export interface PendingAction {
  type: string;
  at: string;
}

export interface ConferenceBridge {
  conference_number?: string;
  conference_url?: string;
}

export interface IncidentBody {
  type: 'incident_body';
  details?: string;
}

export interface Acknowledgement {
  at: string;
  acknowledger: Reference;
}

export interface IncidentCreateInput {
  type: 'incident';
  title: string;
  service: { id: string; type: 'service_reference' };
  body?: { type: 'incident_body'; details: string };
  urgency?: 'high' | 'low';
  incident_key?: string;
  priority?: { id: string; type: 'priority_reference' };
  escalation_policy?: { id: string; type: 'escalation_policy_reference' };
  conference_bridge?: ConferenceBridge;
  assignments?: Array<{ assignee: { id: string; type: 'user_reference' } }>;
}

export interface IncidentUpdateInput {
  type: 'incident_reference';
  status?: 'acknowledged' | 'resolved';
  resolution?: string;
  title?: string;
  urgency?: 'high' | 'low';
  priority?: { id: string; type: 'priority_reference' };
  escalation_level?: number;
  assignments?: Array<{ assignee: { id: string; type: 'user_reference' } }>;
  escalation_policy?: { id: string; type: 'escalation_policy_reference' };
  conference_bridge?: ConferenceBridge;
}

// =============================================================================
// Alert
// =============================================================================

export interface Alert {
  id: string;
  type: string;
  summary?: string;
  self?: string;
  html_url?: string;
  created_at?: string;
  status: 'triggered' | 'acknowledged' | 'resolved';
  alert_key?: string;
  service?: Reference;
  first_trigger_log_entry?: Reference;
  incident?: Reference;
  suppressed?: boolean;
  severity?: string;
  integration?: Reference;
  body?: {
    type?: string;
    contexts?: Array<{ type: string; href?: string; text?: string }>;
    details?: Record<string, unknown>;
  };
}

// =============================================================================
// Escalation Policy
// =============================================================================

export interface EscalationPolicy {
  id: string;
  type: string;
  summary?: string;
  self?: string;
  html_url?: string;
  name: string;
  description?: string;
  num_loops?: number;
  on_call_handoff_notifications?: 'if_has_services' | 'always';
  escalation_rules: EscalationRule[];
  services?: Reference[];
  teams?: Reference[];
}

export interface EscalationRule {
  id?: string;
  escalation_delay_in_minutes: number;
  targets: EscalationTarget[];
}

export interface EscalationTarget {
  id: string;
  type: 'user_reference' | 'schedule_reference' | 'user' | 'schedule';
  summary?: string;
}

export interface EscalationPolicyCreateInput {
  name: string;
  description?: string;
  num_loops?: number;
  on_call_handoff_notifications?: 'if_has_services' | 'always';
  escalation_rules: EscalationRule[];
  teams?: Array<{ id: string; type: 'team_reference' }>;
}

export interface EscalationPolicyUpdateInput {
  name?: string;
  description?: string;
  num_loops?: number;
  on_call_handoff_notifications?: 'if_has_services' | 'always';
  escalation_rules?: EscalationRule[];
  teams?: Array<{ id: string; type: 'team_reference' }>;
}

// =============================================================================
// Schedule
// =============================================================================

export interface Schedule {
  id: string;
  type: string;
  summary?: string;
  self?: string;
  html_url?: string;
  name: string;
  description?: string;
  time_zone: string;
  escalation_policies?: Reference[];
  users?: Reference[];
  teams?: Reference[];
  schedule_layers?: ScheduleLayer[];
  override_subschedule?: OverrideSubschedule;
  final_schedule?: FinalSchedule;
}

export interface ScheduleLayer {
  id?: string;
  name?: string;
  start: string;
  end?: string | null;
  rotation_virtual_start: string;
  rotation_turn_length_seconds: number;
  users: Array<{ user: Reference }>;
  restrictions?: Restriction[];
}

export interface Restriction {
  type: 'daily_restriction' | 'weekly_restriction';
  start_time_of_day: string;
  duration_seconds: number;
  start_day_of_week?: number;
}

export interface OverrideSubschedule {
  name: string;
  rendered_schedule_entries?: RenderedScheduleEntry[];
  rendered_coverage_percentage?: number;
}

export interface FinalSchedule {
  name: string;
  rendered_schedule_entries?: RenderedScheduleEntry[];
  rendered_coverage_percentage?: number;
}

export interface RenderedScheduleEntry {
  start: string;
  end: string;
  user: Reference;
}

export interface ScheduleOverride {
  id?: string;
  type?: string;
  start: string;
  end: string;
  user: Reference;
}

export interface ScheduleCreateInput {
  name: string;
  description?: string;
  time_zone: string;
  schedule_layers: ScheduleLayer[];
  teams?: Array<{ id: string; type: 'team_reference' }>;
}

export interface ScheduleOverrideInput {
  start: string;
  end: string;
  user: { id: string; type: 'user_reference' };
}

// =============================================================================
// On-Call
// =============================================================================

export interface OnCall {
  escalation_policy?: Reference;
  user?: Reference;
  schedule?: Reference;
  escalation_level?: number;
  start?: string;
  end?: string | null;
}

// =============================================================================
// Team
// =============================================================================

export interface Team {
  id: string;
  type: string;
  summary?: string;
  self?: string;
  html_url?: string;
  name: string;
  description?: string;
  default_role?: string;
  parent?: Reference;
}

export interface TeamCreateInput {
  name: string;
  description?: string;
  parent?: { id: string; type: 'team_reference' };
}

export interface TeamUpdateInput {
  name?: string;
  description?: string;
  parent?: { id: string; type: 'team_reference' } | null;
}

export interface TeamMember {
  user: Reference;
  role?: string;
}

// =============================================================================
// Log Entry
// =============================================================================

export interface LogEntry {
  id: string;
  type: string;
  summary?: string;
  self?: string;
  html_url?: string;
  created_at?: string;
  agent?: Reference;
  channel?: {
    type: string;
    summary?: string;
    details?: Record<string, unknown>;
  };
  service?: Reference;
  incident?: Reference;
  teams?: Reference[];
  contexts?: Array<{ type: string; href?: string; text?: string }>;
  event_details?: {
    description?: string;
  };
}

// =============================================================================
// Note
// =============================================================================

export interface IncidentNote {
  id: string;
  user?: Reference;
  content: string;
  created_at?: string;
}

// =============================================================================
// Response Plays
// =============================================================================

export interface ResponsePlay {
  id: string;
  type: string;
  summary?: string;
  self?: string;
  name: string;
  description?: string;
  team?: Reference;
  subscribers?: Reference[];
  subscribers_message?: string;
  responders?: Responder[];
  responders_message?: string;
  runnability?: 'services' | 'teams' | 'responders';
  conference_number?: string;
  conference_url?: string;
  conference_type?: 'none' | 'manual' | 'zoom';
}

export interface Responder {
  type: 'user_reference' | 'escalation_policy_reference';
  id: string;
  name?: string;
}

// =============================================================================
// Vendor
// =============================================================================

export interface Vendor {
  id: string;
  type: string;
  summary?: string;
  self?: string;
  name: string;
  website_url?: string;
  logo_url?: string;
  thumbnail_url?: string;
  description?: string;
  integration_guide_url?: string;
  alert_creation_default?: string;
  alert_creation_editable?: boolean;
  is_pd_cef?: boolean;
}

// =============================================================================
// Ability
// =============================================================================

export interface Ability {
  name: string;
}

// =============================================================================
// Add-on
// =============================================================================

export interface Addon {
  id: string;
  type: string;
  summary?: string;
  self?: string;
  name: string;
  src: string;
  services?: Reference[];
}

// =============================================================================
// Maintenance Window
// =============================================================================

export interface MaintenanceWindow {
  id: string;
  type: string;
  summary?: string;
  self?: string;
  sequence_number?: number;
  start_time: string;
  end_time: string;
  description?: string;
  services?: Reference[];
  teams?: Reference[];
  created_by?: Reference;
}

export interface MaintenanceWindowCreateInput {
  type: 'maintenance_window';
  start_time: string;
  end_time: string;
  description?: string;
  services: Array<{ id: string; type: 'service_reference' }>;
}

// =============================================================================
// Extension
// =============================================================================

export interface Extension {
  id: string;
  type: string;
  summary?: string;
  self?: string;
  html_url?: string;
  name: string;
  endpoint_url?: string;
  extension_objects?: Reference[];
  extension_schema?: Reference;
  config?: Record<string, unknown>;
  temporarily_disabled?: boolean;
}

// =============================================================================
// Tag
// =============================================================================

export interface Tag {
  id: string;
  type: string;
  summary?: string;
  self?: string;
  label: string;
}

// =============================================================================
// Business Service
// =============================================================================

export interface BusinessService {
  id: string;
  type: string;
  summary?: string;
  self?: string;
  html_url?: string;
  name: string;
  description?: string;
  point_of_contact?: string;
  team?: Reference;
}

export interface BusinessServiceCreateInput {
  name: string;
  description?: string;
  point_of_contact?: string;
  team?: { id: string; type: 'team_reference' };
}

// =============================================================================
// Analytics
// =============================================================================

export interface AnalyticsIncident {
  incident_id: string;
  incident_number: number;
  title: string;
  description?: string;
  created_at: string;
  resolved_at?: string;
  urgency: 'high' | 'low';
  status: 'triggered' | 'acknowledged' | 'resolved';
  service_id: string;
  service_name: string;
  team_id?: string;
  team_name?: string;
  escalation_policy_id?: string;
  escalation_policy_name?: string;
  priority_id?: string;
  priority_name?: string;
  seconds_to_first_ack?: number;
  seconds_to_resolve?: number;
  seconds_to_engage?: number;
  seconds_to_mobilize?: number;
  engaged_seconds?: number;
  engaged_user_count?: number;
  assignment_count?: number;
  acknowledgement_count?: number;
  timeout_escalation_count?: number;
  manual_escalation_count?: number;
  reassignment_count?: number;
  snoozed_seconds?: number;
}

// =============================================================================
// Response Format
// =============================================================================

export type ResponseFormat = 'json' | 'markdown';
