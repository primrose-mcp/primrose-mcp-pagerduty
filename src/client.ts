/**
 * PagerDuty API Client
 *
 * This file handles all HTTP communication with the PagerDuty REST API.
 *
 * MULTI-TENANT: This client receives credentials per-request via TenantCredentials,
 * allowing a single server to serve multiple tenants with different API keys.
 */

import type {
  Addon,
  Alert,
  AnalyticsIncident,
  BusinessService,
  BusinessServiceCreateInput,
  EscalationPolicy,
  EscalationPolicyCreateInput,
  EscalationPolicyUpdateInput,
  Extension,
  Incident,
  IncidentCreateInput,
  IncidentNote,
  IncidentUpdateInput,
  LogEntry,
  MaintenanceWindow,
  MaintenanceWindowCreateInput,
  OnCall,
  PaginatedResponse,
  PaginationParams,
  Priority,
  ResponsePlay,
  Schedule,
  ScheduleCreateInput,
  ScheduleOverride,
  ScheduleOverrideInput,
  Service,
  ServiceCreateInput,
  ServiceUpdateInput,
  Tag,
  Team,
  TeamCreateInput,
  TeamMember,
  TeamUpdateInput,
  User,
  UserCreateInput,
  UserUpdateInput,
  Vendor,
} from './types/entities.js';
import type { TenantCredentials } from './types/env.js';
import {
  AuthenticationError,
  FromHeaderRequiredError,
  NotFoundError,
  PagerDutyApiError,
  RateLimitError,
} from './utils/errors.js';

// =============================================================================
// Configuration
// =============================================================================

const API_BASE_URL = 'https://api.pagerduty.com';

// =============================================================================
// PagerDuty Client Interface
// =============================================================================

export interface PagerDutyClient {
  // Connection
  testConnection(): Promise<{ connected: boolean; message: string }>;

  // Abilities
  listAbilities(): Promise<string[]>;
  testAbility(ability: string): Promise<boolean>;

  // Incidents
  listIncidents(params?: IncidentListParams): Promise<PaginatedResponse<Incident>>;
  getIncident(id: string): Promise<Incident>;
  createIncident(input: IncidentCreateInput): Promise<Incident>;
  updateIncident(id: string, input: IncidentUpdateInput): Promise<Incident>;
  acknowledgeIncident(id: string): Promise<Incident>;
  resolveIncident(id: string, resolution?: string): Promise<Incident>;
  snoozeIncident(id: string, durationSeconds: number): Promise<Incident>;
  mergeIncidents(targetId: string, sourceIds: string[]): Promise<Incident>;
  listIncidentAlerts(incidentId: string, params?: PaginationParams): Promise<PaginatedResponse<Alert>>;
  listIncidentLogEntries(incidentId: string, params?: PaginationParams): Promise<PaginatedResponse<LogEntry>>;
  listIncidentNotes(incidentId: string): Promise<IncidentNote[]>;
  addIncidentNote(incidentId: string, content: string): Promise<IncidentNote>;

  // Services
  listServices(params?: ServiceListParams): Promise<PaginatedResponse<Service>>;
  getService(id: string, include?: string[]): Promise<Service>;
  createService(input: ServiceCreateInput): Promise<Service>;
  updateService(id: string, input: ServiceUpdateInput): Promise<Service>;
  deleteService(id: string): Promise<void>;

  // Users
  listUsers(params?: UserListParams): Promise<PaginatedResponse<User>>;
  getUser(id: string, include?: string[]): Promise<User>;
  getCurrentUser(): Promise<User>;
  createUser(input: UserCreateInput): Promise<User>;
  updateUser(id: string, input: UserUpdateInput): Promise<User>;
  deleteUser(id: string): Promise<void>;

  // Escalation Policies
  listEscalationPolicies(params?: EscalationPolicyListParams): Promise<PaginatedResponse<EscalationPolicy>>;
  getEscalationPolicy(id: string, include?: string[]): Promise<EscalationPolicy>;
  createEscalationPolicy(input: EscalationPolicyCreateInput): Promise<EscalationPolicy>;
  updateEscalationPolicy(id: string, input: EscalationPolicyUpdateInput): Promise<EscalationPolicy>;
  deleteEscalationPolicy(id: string): Promise<void>;

  // Schedules
  listSchedules(params?: ScheduleListParams): Promise<PaginatedResponse<Schedule>>;
  getSchedule(id: string, since?: string, until?: string, timeZone?: string): Promise<Schedule>;
  createSchedule(input: ScheduleCreateInput): Promise<Schedule>;
  deleteSchedule(id: string): Promise<void>;
  listScheduleOverrides(scheduleId: string, since: string, until: string): Promise<ScheduleOverride[]>;
  createScheduleOverride(scheduleId: string, override: ScheduleOverrideInput): Promise<ScheduleOverride>;
  deleteScheduleOverride(scheduleId: string, overrideId: string): Promise<void>;

  // On-Calls
  listOnCalls(params?: OnCallListParams): Promise<PaginatedResponse<OnCall>>;

  // Teams
  listTeams(params?: TeamListParams): Promise<PaginatedResponse<Team>>;
  getTeam(id: string): Promise<Team>;
  createTeam(input: TeamCreateInput): Promise<Team>;
  updateTeam(id: string, input: TeamUpdateInput): Promise<Team>;
  deleteTeam(id: string): Promise<void>;
  listTeamMembers(teamId: string): Promise<TeamMember[]>;
  addTeamMember(teamId: string, userId: string, role?: string): Promise<void>;
  removeTeamMember(teamId: string, userId: string): Promise<void>;

  // Priorities
  listPriorities(): Promise<Priority[]>;

  // Vendors
  listVendors(params?: PaginationParams): Promise<PaginatedResponse<Vendor>>;
  getVendor(id: string): Promise<Vendor>;

  // Log Entries
  listLogEntries(params?: LogEntryListParams): Promise<PaginatedResponse<LogEntry>>;
  getLogEntry(id: string): Promise<LogEntry>;

  // Addons
  listAddons(params?: PaginationParams): Promise<PaginatedResponse<Addon>>;

  // Maintenance Windows
  listMaintenanceWindows(params?: MaintenanceWindowListParams): Promise<PaginatedResponse<MaintenanceWindow>>;
  getMaintenanceWindow(id: string): Promise<MaintenanceWindow>;
  createMaintenanceWindow(input: MaintenanceWindowCreateInput): Promise<MaintenanceWindow>;
  deleteMaintenanceWindow(id: string): Promise<void>;

  // Extensions
  listExtensions(params?: PaginationParams): Promise<PaginatedResponse<Extension>>;
  getExtension(id: string): Promise<Extension>;

  // Response Plays
  listResponsePlays(): Promise<ResponsePlay[]>;
  runResponsePlay(responsePlayId: string, incidentId: string): Promise<void>;

  // Tags
  listTags(params?: PaginationParams): Promise<PaginatedResponse<Tag>>;
  createTag(label: string): Promise<Tag>;
  deleteTag(id: string): Promise<void>;

  // Business Services
  listBusinessServices(params?: PaginationParams): Promise<PaginatedResponse<BusinessService>>;
  getBusinessService(id: string): Promise<BusinessService>;
  createBusinessService(input: BusinessServiceCreateInput): Promise<BusinessService>;
  deleteBusinessService(id: string): Promise<void>;

  // Analytics
  getIncidentAnalytics(
    since: string,
    until: string,
    filters?: AnalyticsFilters
  ): Promise<AnalyticsIncident[]>;
}

// =============================================================================
// List Parameter Types
// =============================================================================

export interface IncidentListParams extends PaginationParams {
  statuses?: Array<'triggered' | 'acknowledged' | 'resolved'>;
  urgencies?: Array<'high' | 'low'>;
  serviceIds?: string[];
  teamIds?: string[];
  userIds?: string[];
  since?: string;
  until?: string;
  sortBy?: string;
  include?: string[];
}

export interface ServiceListParams extends PaginationParams {
  teamIds?: string[];
  include?: string[];
  query?: string;
  sortBy?: string;
}

export interface UserListParams extends PaginationParams {
  teamIds?: string[];
  include?: string[];
  query?: string;
}

export interface EscalationPolicyListParams extends PaginationParams {
  teamIds?: string[];
  userIds?: string[];
  include?: string[];
  query?: string;
  sortBy?: string;
}

export interface ScheduleListParams extends PaginationParams {
  query?: string;
  include?: string[];
}

export interface OnCallListParams extends PaginationParams {
  scheduleIds?: string[];
  userIds?: string[];
  escalationPolicyIds?: string[];
  since?: string;
  until?: string;
  earliest?: boolean;
  include?: string[];
}

export interface TeamListParams extends PaginationParams {
  query?: string;
}

export interface LogEntryListParams extends PaginationParams {
  since?: string;
  until?: string;
  isOverview?: boolean;
  include?: string[];
  timeZone?: string;
}

export interface MaintenanceWindowListParams extends PaginationParams {
  serviceIds?: string[];
  teamIds?: string[];
  filter?: 'past' | 'future' | 'ongoing' | 'all';
  query?: string;
  include?: string[];
}

export interface AnalyticsFilters {
  serviceIds?: string[];
  teamIds?: string[];
  urgency?: 'high' | 'low';
}

// =============================================================================
// PagerDuty Client Implementation
// =============================================================================

class PagerDutyClientImpl implements PagerDutyClient {
  private credentials: TenantCredentials;
  private baseUrl: string;

  constructor(credentials: TenantCredentials) {
    this.credentials = credentials;
    this.baseUrl = API_BASE_URL;
  }

  // ===========================================================================
  // HTTP Request Helper
  // ===========================================================================

  private getAuthHeaders(): Record<string, string> {
    if (!this.credentials.apiKey) {
      throw new AuthenticationError(
        'No credentials provided. Include X-PagerDuty-API-Key header.'
      );
    }

    return {
      Authorization: `Token token=${this.credentials.apiKey}`,
      'Content-Type': 'application/json',
    };
  }

  private getFromHeader(): Record<string, string> {
    if (!this.credentials.fromEmail) {
      throw new FromHeaderRequiredError();
    }
    return { From: this.credentials.fromEmail };
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    requiresFrom = false
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;

    const headers: Record<string, string> = {
      ...this.getAuthHeaders(),
      ...(requiresFrom ? this.getFromHeader() : {}),
      ...(options.headers as Record<string, string> || {}),
    };

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (response.status === 429) {
      const retryAfter = response.headers.get('Retry-After');
      throw new RateLimitError('Rate limit exceeded', retryAfter ? parseInt(retryAfter, 10) : 60);
    }

    if (response.status === 401 || response.status === 403) {
      throw new AuthenticationError('Authentication failed. Check your API credentials.');
    }

    if (response.status === 404) {
      throw new NotFoundError('Resource', endpoint);
    }

    if (!response.ok) {
      const errorBody = await response.text();
      let message = `API error: ${response.status}`;
      try {
        const errorJson = JSON.parse(errorBody);
        message = errorJson.error?.message || errorJson.message || message;
      } catch {
        // Use default message
      }
      throw new PagerDutyApiError(message, response.status);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return response.json() as Promise<T>;
  }

  private buildQueryString(params: Record<string, unknown>): string {
    const searchParams = new URLSearchParams();

    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null) continue;

      if (Array.isArray(value)) {
        for (const item of value) {
          searchParams.append(`${key}[]`, String(item));
        }
      } else {
        searchParams.append(key, String(value));
      }
    }

    const queryString = searchParams.toString();
    return queryString ? `?${queryString}` : '';
  }

  // ===========================================================================
  // Connection
  // ===========================================================================

  async testConnection(): Promise<{ connected: boolean; message: string }> {
    try {
      await this.request('/abilities');
      return { connected: true, message: 'Successfully connected to PagerDuty' };
    } catch (error) {
      return {
        connected: false,
        message: error instanceof Error ? error.message : 'Connection failed',
      };
    }
  }

  // ===========================================================================
  // Abilities
  // ===========================================================================

  async listAbilities(): Promise<string[]> {
    const response = await this.request<{ abilities: string[] }>('/abilities');
    return response.abilities;
  }

  async testAbility(ability: string): Promise<boolean> {
    try {
      await this.request(`/abilities/${ability}`);
      return true;
    } catch {
      return false;
    }
  }

  // ===========================================================================
  // Incidents
  // ===========================================================================

  async listIncidents(params: IncidentListParams = {}): Promise<PaginatedResponse<Incident>> {
    const queryParams: Record<string, unknown> = {
      limit: params.limit || 25,
      offset: params.offset || 0,
      total: params.total !== false,
    };

    if (params.statuses?.length) queryParams['statuses'] = params.statuses;
    if (params.urgencies?.length) queryParams['urgencies'] = params.urgencies;
    if (params.serviceIds?.length) queryParams['service_ids'] = params.serviceIds;
    if (params.teamIds?.length) queryParams['team_ids'] = params.teamIds;
    if (params.userIds?.length) queryParams['user_ids'] = params.userIds;
    if (params.since) queryParams['since'] = params.since;
    if (params.until) queryParams['until'] = params.until;
    if (params.sortBy) queryParams['sort_by'] = params.sortBy;
    if (params.include?.length) queryParams['include'] = params.include;

    const response = await this.request<{
      incidents: Incident[];
      limit: number;
      offset: number;
      total?: number;
      more: boolean;
    }>(`/incidents${this.buildQueryString(queryParams)}`);

    return {
      items: response.incidents,
      count: response.incidents.length,
      total: response.total,
      hasMore: response.more,
      nextOffset: response.more ? (response.offset || 0) + response.incidents.length : undefined,
    };
  }

  async getIncident(id: string): Promise<Incident> {
    const response = await this.request<{ incident: Incident }>(`/incidents/${id}`);
    return response.incident;
  }

  async createIncident(input: IncidentCreateInput): Promise<Incident> {
    const response = await this.request<{ incident: Incident }>(
      '/incidents',
      {
        method: 'POST',
        body: JSON.stringify({ incident: input }),
      },
      true
    );
    return response.incident;
  }

  async updateIncident(id: string, input: IncidentUpdateInput): Promise<Incident> {
    const response = await this.request<{ incident: Incident }>(
      `/incidents/${id}`,
      {
        method: 'PUT',
        body: JSON.stringify({ incident: { ...input, id } }),
      },
      true
    );
    return response.incident;
  }

  async acknowledgeIncident(id: string): Promise<Incident> {
    return this.updateIncident(id, { type: 'incident_reference', status: 'acknowledged' });
  }

  async resolveIncident(id: string, resolution?: string): Promise<Incident> {
    return this.updateIncident(id, {
      type: 'incident_reference',
      status: 'resolved',
      resolution,
    });
  }

  async snoozeIncident(id: string, durationSeconds: number): Promise<Incident> {
    const response = await this.request<{ incident: Incident }>(
      `/incidents/${id}/snooze`,
      {
        method: 'POST',
        body: JSON.stringify({ duration: durationSeconds }),
      },
      true
    );
    return response.incident;
  }

  async mergeIncidents(targetId: string, sourceIds: string[]): Promise<Incident> {
    const response = await this.request<{ incident: Incident }>(
      `/incidents/${targetId}/merge`,
      {
        method: 'PUT',
        body: JSON.stringify({
          source_incidents: sourceIds.map((id) => ({
            id,
            type: 'incident_reference',
          })),
        }),
      },
      true
    );
    return response.incident;
  }

  async listIncidentAlerts(
    incidentId: string,
    params: PaginationParams = {}
  ): Promise<PaginatedResponse<Alert>> {
    const queryParams = {
      limit: params.limit || 25,
      offset: params.offset || 0,
    };

    const response = await this.request<{
      alerts: Alert[];
      limit: number;
      offset: number;
      total?: number;
      more: boolean;
    }>(`/incidents/${incidentId}/alerts${this.buildQueryString(queryParams)}`);

    return {
      items: response.alerts,
      count: response.alerts.length,
      total: response.total,
      hasMore: response.more,
      nextOffset: response.more ? (response.offset || 0) + response.alerts.length : undefined,
    };
  }

  async listIncidentLogEntries(
    incidentId: string,
    params: PaginationParams = {}
  ): Promise<PaginatedResponse<LogEntry>> {
    const queryParams = {
      limit: params.limit || 25,
      offset: params.offset || 0,
    };

    const response = await this.request<{
      log_entries: LogEntry[];
      limit: number;
      offset: number;
      total?: number;
      more: boolean;
    }>(`/incidents/${incidentId}/log_entries${this.buildQueryString(queryParams)}`);

    return {
      items: response.log_entries,
      count: response.log_entries.length,
      total: response.total,
      hasMore: response.more,
      nextOffset: response.more ? (response.offset || 0) + response.log_entries.length : undefined,
    };
  }

  async listIncidentNotes(incidentId: string): Promise<IncidentNote[]> {
    const response = await this.request<{ notes: IncidentNote[] }>(
      `/incidents/${incidentId}/notes`
    );
    return response.notes;
  }

  async addIncidentNote(incidentId: string, content: string): Promise<IncidentNote> {
    const response = await this.request<{ note: IncidentNote }>(
      `/incidents/${incidentId}/notes`,
      {
        method: 'POST',
        body: JSON.stringify({ note: { content } }),
      },
      true
    );
    return response.note;
  }

  // ===========================================================================
  // Services
  // ===========================================================================

  async listServices(params: ServiceListParams = {}): Promise<PaginatedResponse<Service>> {
    const queryParams: Record<string, unknown> = {
      limit: params.limit || 25,
      offset: params.offset || 0,
      total: params.total !== false,
    };

    if (params.teamIds?.length) queryParams['team_ids'] = params.teamIds;
    if (params.include?.length) queryParams['include'] = params.include;
    if (params.query) queryParams['query'] = params.query;
    if (params.sortBy) queryParams['sort_by'] = params.sortBy;

    const response = await this.request<{
      services: Service[];
      limit: number;
      offset: number;
      total?: number;
      more: boolean;
    }>(`/services${this.buildQueryString(queryParams)}`);

    return {
      items: response.services,
      count: response.services.length,
      total: response.total,
      hasMore: response.more,
      nextOffset: response.more ? (response.offset || 0) + response.services.length : undefined,
    };
  }

  async getService(id: string, include?: string[]): Promise<Service> {
    const queryParams = include?.length ? { include } : {};
    const response = await this.request<{ service: Service }>(
      `/services/${id}${this.buildQueryString(queryParams)}`
    );
    return response.service;
  }

  async createService(input: ServiceCreateInput): Promise<Service> {
    const response = await this.request<{ service: Service }>('/services', {
      method: 'POST',
      body: JSON.stringify({ service: input }),
    });
    return response.service;
  }

  async updateService(id: string, input: ServiceUpdateInput): Promise<Service> {
    const response = await this.request<{ service: Service }>(`/services/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ service: input }),
    });
    return response.service;
  }

  async deleteService(id: string): Promise<void> {
    await this.request(`/services/${id}`, { method: 'DELETE' });
  }

  // ===========================================================================
  // Users
  // ===========================================================================

  async listUsers(params: UserListParams = {}): Promise<PaginatedResponse<User>> {
    const queryParams: Record<string, unknown> = {
      limit: params.limit || 25,
      offset: params.offset || 0,
      total: params.total !== false,
    };

    if (params.teamIds?.length) queryParams['team_ids'] = params.teamIds;
    if (params.include?.length) queryParams['include'] = params.include;
    if (params.query) queryParams['query'] = params.query;

    const response = await this.request<{
      users: User[];
      limit: number;
      offset: number;
      total?: number;
      more: boolean;
    }>(`/users${this.buildQueryString(queryParams)}`);

    return {
      items: response.users,
      count: response.users.length,
      total: response.total,
      hasMore: response.more,
      nextOffset: response.more ? (response.offset || 0) + response.users.length : undefined,
    };
  }

  async getUser(id: string, include?: string[]): Promise<User> {
    const queryParams = include?.length ? { include } : {};
    const response = await this.request<{ user: User }>(
      `/users/${id}${this.buildQueryString(queryParams)}`
    );
    return response.user;
  }

  async getCurrentUser(): Promise<User> {
    const response = await this.request<{ user: User }>('/users/me');
    return response.user;
  }

  async createUser(input: UserCreateInput): Promise<User> {
    const response = await this.request<{ user: User }>(
      '/users',
      {
        method: 'POST',
        body: JSON.stringify({ user: input }),
      },
      true
    );
    return response.user;
  }

  async updateUser(id: string, input: UserUpdateInput): Promise<User> {
    const response = await this.request<{ user: User }>(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ user: input }),
    });
    return response.user;
  }

  async deleteUser(id: string): Promise<void> {
    await this.request(`/users/${id}`, { method: 'DELETE' });
  }

  // ===========================================================================
  // Escalation Policies
  // ===========================================================================

  async listEscalationPolicies(
    params: EscalationPolicyListParams = {}
  ): Promise<PaginatedResponse<EscalationPolicy>> {
    const queryParams: Record<string, unknown> = {
      limit: params.limit || 25,
      offset: params.offset || 0,
      total: params.total !== false,
    };

    if (params.teamIds?.length) queryParams['team_ids'] = params.teamIds;
    if (params.userIds?.length) queryParams['user_ids'] = params.userIds;
    if (params.include?.length) queryParams['include'] = params.include;
    if (params.query) queryParams['query'] = params.query;
    if (params.sortBy) queryParams['sort_by'] = params.sortBy;

    const response = await this.request<{
      escalation_policies: EscalationPolicy[];
      limit: number;
      offset: number;
      total?: number;
      more: boolean;
    }>(`/escalation_policies${this.buildQueryString(queryParams)}`);

    return {
      items: response.escalation_policies,
      count: response.escalation_policies.length,
      total: response.total,
      hasMore: response.more,
      nextOffset: response.more
        ? (response.offset || 0) + response.escalation_policies.length
        : undefined,
    };
  }

  async getEscalationPolicy(id: string, include?: string[]): Promise<EscalationPolicy> {
    const queryParams = include?.length ? { include } : {};
    const response = await this.request<{ escalation_policy: EscalationPolicy }>(
      `/escalation_policies/${id}${this.buildQueryString(queryParams)}`
    );
    return response.escalation_policy;
  }

  async createEscalationPolicy(input: EscalationPolicyCreateInput): Promise<EscalationPolicy> {
    const response = await this.request<{ escalation_policy: EscalationPolicy }>(
      '/escalation_policies',
      {
        method: 'POST',
        body: JSON.stringify({ escalation_policy: input }),
      }
    );
    return response.escalation_policy;
  }

  async updateEscalationPolicy(
    id: string,
    input: EscalationPolicyUpdateInput
  ): Promise<EscalationPolicy> {
    const response = await this.request<{ escalation_policy: EscalationPolicy }>(
      `/escalation_policies/${id}`,
      {
        method: 'PUT',
        body: JSON.stringify({ escalation_policy: input }),
      }
    );
    return response.escalation_policy;
  }

  async deleteEscalationPolicy(id: string): Promise<void> {
    await this.request(`/escalation_policies/${id}`, { method: 'DELETE' });
  }

  // ===========================================================================
  // Schedules
  // ===========================================================================

  async listSchedules(params: ScheduleListParams = {}): Promise<PaginatedResponse<Schedule>> {
    const queryParams: Record<string, unknown> = {
      limit: params.limit || 25,
      offset: params.offset || 0,
      total: params.total !== false,
    };

    if (params.query) queryParams['query'] = params.query;
    if (params.include?.length) queryParams['include'] = params.include;

    const response = await this.request<{
      schedules: Schedule[];
      limit: number;
      offset: number;
      total?: number;
      more: boolean;
    }>(`/schedules${this.buildQueryString(queryParams)}`);

    return {
      items: response.schedules,
      count: response.schedules.length,
      total: response.total,
      hasMore: response.more,
      nextOffset: response.more ? (response.offset || 0) + response.schedules.length : undefined,
    };
  }

  async getSchedule(
    id: string,
    since?: string,
    until?: string,
    timeZone?: string
  ): Promise<Schedule> {
    const queryParams: Record<string, unknown> = {};
    if (since) queryParams['since'] = since;
    if (until) queryParams['until'] = until;
    if (timeZone) queryParams['time_zone'] = timeZone;

    const response = await this.request<{ schedule: Schedule }>(
      `/schedules/${id}${this.buildQueryString(queryParams)}`
    );
    return response.schedule;
  }

  async createSchedule(input: ScheduleCreateInput): Promise<Schedule> {
    const response = await this.request<{ schedule: Schedule }>('/schedules', {
      method: 'POST',
      body: JSON.stringify({ schedule: input }),
    });
    return response.schedule;
  }

  async deleteSchedule(id: string): Promise<void> {
    await this.request(`/schedules/${id}`, { method: 'DELETE' });
  }

  async listScheduleOverrides(
    scheduleId: string,
    since: string,
    until: string
  ): Promise<ScheduleOverride[]> {
    const queryParams = { since, until };
    const response = await this.request<{ overrides: ScheduleOverride[] }>(
      `/schedules/${scheduleId}/overrides${this.buildQueryString(queryParams)}`
    );
    return response.overrides;
  }

  async createScheduleOverride(
    scheduleId: string,
    override: ScheduleOverrideInput
  ): Promise<ScheduleOverride> {
    const response = await this.request<{ override: ScheduleOverride }>(
      `/schedules/${scheduleId}/overrides`,
      {
        method: 'POST',
        body: JSON.stringify({ override }),
      }
    );
    return response.override;
  }

  async deleteScheduleOverride(scheduleId: string, overrideId: string): Promise<void> {
    await this.request(`/schedules/${scheduleId}/overrides/${overrideId}`, { method: 'DELETE' });
  }

  // ===========================================================================
  // On-Calls
  // ===========================================================================

  async listOnCalls(params: OnCallListParams = {}): Promise<PaginatedResponse<OnCall>> {
    const queryParams: Record<string, unknown> = {
      limit: params.limit || 25,
      offset: params.offset || 0,
      total: params.total !== false,
    };

    if (params.scheduleIds?.length) queryParams['schedule_ids'] = params.scheduleIds;
    if (params.userIds?.length) queryParams['user_ids'] = params.userIds;
    if (params.escalationPolicyIds?.length)
      queryParams['escalation_policy_ids'] = params.escalationPolicyIds;
    if (params.since) queryParams['since'] = params.since;
    if (params.until) queryParams['until'] = params.until;
    if (params.earliest !== undefined) queryParams['earliest'] = params.earliest;
    if (params.include?.length) queryParams['include'] = params.include;

    const response = await this.request<{
      oncalls: OnCall[];
      limit: number;
      offset: number;
      total?: number;
      more: boolean;
    }>(`/oncalls${this.buildQueryString(queryParams)}`);

    return {
      items: response.oncalls,
      count: response.oncalls.length,
      total: response.total,
      hasMore: response.more,
      nextOffset: response.more ? (response.offset || 0) + response.oncalls.length : undefined,
    };
  }

  // ===========================================================================
  // Teams
  // ===========================================================================

  async listTeams(params: TeamListParams = {}): Promise<PaginatedResponse<Team>> {
    const queryParams: Record<string, unknown> = {
      limit: params.limit || 25,
      offset: params.offset || 0,
      total: params.total !== false,
    };

    if (params.query) queryParams['query'] = params.query;

    const response = await this.request<{
      teams: Team[];
      limit: number;
      offset: number;
      total?: number;
      more: boolean;
    }>(`/teams${this.buildQueryString(queryParams)}`);

    return {
      items: response.teams,
      count: response.teams.length,
      total: response.total,
      hasMore: response.more,
      nextOffset: response.more ? (response.offset || 0) + response.teams.length : undefined,
    };
  }

  async getTeam(id: string): Promise<Team> {
    const response = await this.request<{ team: Team }>(`/teams/${id}`);
    return response.team;
  }

  async createTeam(input: TeamCreateInput): Promise<Team> {
    const response = await this.request<{ team: Team }>('/teams', {
      method: 'POST',
      body: JSON.stringify({ team: input }),
    });
    return response.team;
  }

  async updateTeam(id: string, input: TeamUpdateInput): Promise<Team> {
    const response = await this.request<{ team: Team }>(`/teams/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ team: input }),
    });
    return response.team;
  }

  async deleteTeam(id: string): Promise<void> {
    await this.request(`/teams/${id}`, { method: 'DELETE' });
  }

  async listTeamMembers(teamId: string): Promise<TeamMember[]> {
    const response = await this.request<{ members: TeamMember[] }>(`/teams/${teamId}/members`);
    return response.members;
  }

  async addTeamMember(teamId: string, userId: string, role?: string): Promise<void> {
    await this.request(`/teams/${teamId}/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify({ role: role || 'manager' }),
    });
  }

  async removeTeamMember(teamId: string, userId: string): Promise<void> {
    await this.request(`/teams/${teamId}/users/${userId}`, { method: 'DELETE' });
  }

  // ===========================================================================
  // Priorities
  // ===========================================================================

  async listPriorities(): Promise<Priority[]> {
    const response = await this.request<{ priorities: Priority[] }>('/priorities');
    return response.priorities;
  }

  // ===========================================================================
  // Vendors
  // ===========================================================================

  async listVendors(params: PaginationParams = {}): Promise<PaginatedResponse<Vendor>> {
    const queryParams = {
      limit: params.limit || 25,
      offset: params.offset || 0,
    };

    const response = await this.request<{
      vendors: Vendor[];
      limit: number;
      offset: number;
      total?: number;
      more: boolean;
    }>(`/vendors${this.buildQueryString(queryParams)}`);

    return {
      items: response.vendors,
      count: response.vendors.length,
      total: response.total,
      hasMore: response.more,
      nextOffset: response.more ? (response.offset || 0) + response.vendors.length : undefined,
    };
  }

  async getVendor(id: string): Promise<Vendor> {
    const response = await this.request<{ vendor: Vendor }>(`/vendors/${id}`);
    return response.vendor;
  }

  // ===========================================================================
  // Log Entries
  // ===========================================================================

  async listLogEntries(params: LogEntryListParams = {}): Promise<PaginatedResponse<LogEntry>> {
    const queryParams: Record<string, unknown> = {
      limit: params.limit || 25,
      offset: params.offset || 0,
      total: params.total !== false,
    };

    if (params.since) queryParams['since'] = params.since;
    if (params.until) queryParams['until'] = params.until;
    if (params.isOverview !== undefined) queryParams['is_overview'] = params.isOverview;
    if (params.include?.length) queryParams['include'] = params.include;
    if (params.timeZone) queryParams['time_zone'] = params.timeZone;

    const response = await this.request<{
      log_entries: LogEntry[];
      limit: number;
      offset: number;
      total?: number;
      more: boolean;
    }>(`/log_entries${this.buildQueryString(queryParams)}`);

    return {
      items: response.log_entries,
      count: response.log_entries.length,
      total: response.total,
      hasMore: response.more,
      nextOffset: response.more ? (response.offset || 0) + response.log_entries.length : undefined,
    };
  }

  async getLogEntry(id: string): Promise<LogEntry> {
    const response = await this.request<{ log_entry: LogEntry }>(`/log_entries/${id}`);
    return response.log_entry;
  }

  // ===========================================================================
  // Addons
  // ===========================================================================

  async listAddons(params: PaginationParams = {}): Promise<PaginatedResponse<Addon>> {
    const queryParams = {
      limit: params.limit || 25,
      offset: params.offset || 0,
    };

    const response = await this.request<{
      addons: Addon[];
      limit: number;
      offset: number;
      total?: number;
      more: boolean;
    }>(`/addons${this.buildQueryString(queryParams)}`);

    return {
      items: response.addons,
      count: response.addons.length,
      total: response.total,
      hasMore: response.more,
      nextOffset: response.more ? (response.offset || 0) + response.addons.length : undefined,
    };
  }

  // ===========================================================================
  // Maintenance Windows
  // ===========================================================================

  async listMaintenanceWindows(
    params: MaintenanceWindowListParams = {}
  ): Promise<PaginatedResponse<MaintenanceWindow>> {
    const queryParams: Record<string, unknown> = {
      limit: params.limit || 25,
      offset: params.offset || 0,
      total: params.total !== false,
    };

    if (params.serviceIds?.length) queryParams['service_ids'] = params.serviceIds;
    if (params.teamIds?.length) queryParams['team_ids'] = params.teamIds;
    if (params.filter) queryParams['filter'] = params.filter;
    if (params.query) queryParams['query'] = params.query;
    if (params.include?.length) queryParams['include'] = params.include;

    const response = await this.request<{
      maintenance_windows: MaintenanceWindow[];
      limit: number;
      offset: number;
      total?: number;
      more: boolean;
    }>(`/maintenance_windows${this.buildQueryString(queryParams)}`);

    return {
      items: response.maintenance_windows,
      count: response.maintenance_windows.length,
      total: response.total,
      hasMore: response.more,
      nextOffset: response.more
        ? (response.offset || 0) + response.maintenance_windows.length
        : undefined,
    };
  }

  async getMaintenanceWindow(id: string): Promise<MaintenanceWindow> {
    const response = await this.request<{ maintenance_window: MaintenanceWindow }>(
      `/maintenance_windows/${id}`
    );
    return response.maintenance_window;
  }

  async createMaintenanceWindow(input: MaintenanceWindowCreateInput): Promise<MaintenanceWindow> {
    const response = await this.request<{ maintenance_window: MaintenanceWindow }>(
      '/maintenance_windows',
      {
        method: 'POST',
        body: JSON.stringify({ maintenance_window: input }),
      },
      true
    );
    return response.maintenance_window;
  }

  async deleteMaintenanceWindow(id: string): Promise<void> {
    await this.request(`/maintenance_windows/${id}`, { method: 'DELETE' });
  }

  // ===========================================================================
  // Extensions
  // ===========================================================================

  async listExtensions(params: PaginationParams = {}): Promise<PaginatedResponse<Extension>> {
    const queryParams = {
      limit: params.limit || 25,
      offset: params.offset || 0,
    };

    const response = await this.request<{
      extensions: Extension[];
      limit: number;
      offset: number;
      total?: number;
      more: boolean;
    }>(`/extensions${this.buildQueryString(queryParams)}`);

    return {
      items: response.extensions,
      count: response.extensions.length,
      total: response.total,
      hasMore: response.more,
      nextOffset: response.more ? (response.offset || 0) + response.extensions.length : undefined,
    };
  }

  async getExtension(id: string): Promise<Extension> {
    const response = await this.request<{ extension: Extension }>(`/extensions/${id}`);
    return response.extension;
  }

  // ===========================================================================
  // Response Plays
  // ===========================================================================

  async listResponsePlays(): Promise<ResponsePlay[]> {
    const response = await this.request<{ response_plays: ResponsePlay[] }>(
      '/response_plays',
      {},
      true
    );
    return response.response_plays;
  }

  async runResponsePlay(responsePlayId: string, incidentId: string): Promise<void> {
    await this.request(
      `/response_plays/${responsePlayId}/run`,
      {
        method: 'POST',
        body: JSON.stringify({ incident: { id: incidentId, type: 'incident_reference' } }),
      },
      true
    );
  }

  // ===========================================================================
  // Tags
  // ===========================================================================

  async listTags(params: PaginationParams = {}): Promise<PaginatedResponse<Tag>> {
    const queryParams = {
      limit: params.limit || 25,
      offset: params.offset || 0,
    };

    const response = await this.request<{
      tags: Tag[];
      limit: number;
      offset: number;
      total?: number;
      more: boolean;
    }>(`/tags${this.buildQueryString(queryParams)}`);

    return {
      items: response.tags,
      count: response.tags.length,
      total: response.total,
      hasMore: response.more,
      nextOffset: response.more ? (response.offset || 0) + response.tags.length : undefined,
    };
  }

  async createTag(label: string): Promise<Tag> {
    const response = await this.request<{ tag: Tag }>('/tags', {
      method: 'POST',
      body: JSON.stringify({ tag: { type: 'tag', label } }),
    });
    return response.tag;
  }

  async deleteTag(id: string): Promise<void> {
    await this.request(`/tags/${id}`, { method: 'DELETE' });
  }

  // ===========================================================================
  // Business Services
  // ===========================================================================

  async listBusinessServices(
    params: PaginationParams = {}
  ): Promise<PaginatedResponse<BusinessService>> {
    const queryParams = {
      limit: params.limit || 25,
      offset: params.offset || 0,
    };

    const response = await this.request<{
      business_services: BusinessService[];
      limit: number;
      offset: number;
      total?: number;
      more: boolean;
    }>(`/business_services${this.buildQueryString(queryParams)}`);

    return {
      items: response.business_services,
      count: response.business_services.length,
      total: response.total,
      hasMore: response.more,
      nextOffset: response.more
        ? (response.offset || 0) + response.business_services.length
        : undefined,
    };
  }

  async getBusinessService(id: string): Promise<BusinessService> {
    const response = await this.request<{ business_service: BusinessService }>(
      `/business_services/${id}`
    );
    return response.business_service;
  }

  async createBusinessService(input: BusinessServiceCreateInput): Promise<BusinessService> {
    const response = await this.request<{ business_service: BusinessService }>(
      '/business_services',
      {
        method: 'POST',
        body: JSON.stringify({ business_service: input }),
      }
    );
    return response.business_service;
  }

  async deleteBusinessService(id: string): Promise<void> {
    await this.request(`/business_services/${id}`, { method: 'DELETE' });
  }

  // ===========================================================================
  // Analytics
  // ===========================================================================

  async getIncidentAnalytics(
    since: string,
    until: string,
    filters?: AnalyticsFilters
  ): Promise<AnalyticsIncident[]> {
    const body: Record<string, unknown> = {
      filters: {
        created_at_start: since,
        created_at_end: until,
      },
    };

    if (filters?.serviceIds?.length) {
      body.filters = { ...(body.filters as object), service_ids: filters.serviceIds };
    }
    if (filters?.teamIds?.length) {
      body.filters = { ...(body.filters as object), team_ids: filters.teamIds };
    }
    if (filters?.urgency) {
      body.filters = { ...(body.filters as object), urgency: filters.urgency };
    }

    const response = await this.request<{ data: AnalyticsIncident[] }>(
      '/analytics/raw/incidents',
      {
        method: 'POST',
        body: JSON.stringify(body),
      }
    );
    return response.data;
  }
}

// =============================================================================
// Factory Function
// =============================================================================

/**
 * Create a PagerDuty client instance with tenant-specific credentials.
 *
 * MULTI-TENANT: Each request provides its own credentials via headers,
 * allowing a single server deployment to serve multiple tenants.
 *
 * @param credentials - Tenant credentials parsed from request headers
 */
export function createPagerDutyClient(credentials: TenantCredentials): PagerDutyClient {
  return new PagerDutyClientImpl(credentials);
}
