/**
 * Response Formatting Utilities
 *
 * Helpers for formatting tool responses in JSON or Markdown.
 */

import type {
  Alert,
  EscalationPolicy,
  Incident,
  OnCall,
  PaginatedResponse,
  ResponseFormat,
  Schedule,
  Service,
  Team,
  User,
} from '../types/entities.js';
import { PagerDutyApiError, formatErrorForLogging } from './errors.js';

/**
 * MCP tool response type
 */
export interface ToolResponse {
  [key: string]: unknown;
  content: Array<{ type: 'text'; text: string }>;
  isError?: boolean;
}

/**
 * Format a successful response
 */
export function formatResponse(
  data: unknown,
  format: ResponseFormat,
  entityType: string
): ToolResponse {
  if (format === 'markdown') {
    return {
      content: [{ type: 'text', text: formatAsMarkdown(data, entityType) }],
    };
  }
  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
  };
}

/**
 * Format an error response
 */
export function formatError(error: unknown): ToolResponse {
  const errorInfo = formatErrorForLogging(error);

  let message: string;
  if (error instanceof PagerDutyApiError) {
    message = `Error: ${error.message}`;
    if (error.retryable) {
      message += ' (retryable)';
    }
  } else if (error instanceof Error) {
    message = `Error: ${error.message}`;
  } else {
    message = `Error: ${String(error)}`;
  }

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify({ error: message, details: errorInfo }, null, 2),
      },
    ],
    isError: true,
  };
}

/**
 * Format data as Markdown
 */
function formatAsMarkdown(data: unknown, entityType: string): string {
  if (isPaginatedResponse(data)) {
    return formatPaginatedAsMarkdown(data, entityType);
  }

  if (Array.isArray(data)) {
    return formatArrayAsMarkdown(data, entityType);
  }

  if (typeof data === 'object' && data !== null) {
    return formatObjectAsMarkdown(data as Record<string, unknown>, entityType);
  }

  return String(data);
}

/**
 * Type guard for paginated response
 */
function isPaginatedResponse(data: unknown): data is PaginatedResponse<unknown> {
  return (
    typeof data === 'object' &&
    data !== null &&
    'items' in data &&
    Array.isArray((data as PaginatedResponse<unknown>).items)
  );
}

/**
 * Format paginated response as Markdown
 */
function formatPaginatedAsMarkdown(data: PaginatedResponse<unknown>, entityType: string): string {
  const lines: string[] = [];

  lines.push(`## ${capitalize(entityType)}`);
  lines.push('');

  if (data.total !== undefined) {
    lines.push(`**Total:** ${data.total} | **Showing:** ${data.count}`);
  } else {
    lines.push(`**Showing:** ${data.count}`);
  }

  if (data.hasMore) {
    lines.push(`**More available:** Yes (offset: ${data.nextOffset})`);
  }
  lines.push('');

  if (data.items.length === 0) {
    lines.push('_No items found._');
    return lines.join('\n');
  }

  switch (entityType) {
    case 'incidents':
      lines.push(formatIncidentsTable(data.items as Incident[]));
      break;
    case 'services':
      lines.push(formatServicesTable(data.items as Service[]));
      break;
    case 'users':
      lines.push(formatUsersTable(data.items as User[]));
      break;
    case 'teams':
      lines.push(formatTeamsTable(data.items as Team[]));
      break;
    case 'schedules':
      lines.push(formatSchedulesTable(data.items as Schedule[]));
      break;
    case 'escalation_policies':
      lines.push(formatEscalationPoliciesTable(data.items as EscalationPolicy[]));
      break;
    case 'oncalls':
      lines.push(formatOnCallsTable(data.items as OnCall[]));
      break;
    case 'alerts':
      lines.push(formatAlertsTable(data.items as Alert[]));
      break;
    default:
      lines.push(formatGenericTable(data.items));
  }

  return lines.join('\n');
}

/**
 * Format incidents as Markdown table
 */
function formatIncidentsTable(incidents: Incident[]): string {
  const lines: string[] = [];
  lines.push('| ID | Number | Title | Status | Urgency | Service |');
  lines.push('|---|---|---|---|---|---|');

  for (const incident of incidents) {
    lines.push(
      `| ${incident.id} | #${incident.incident_number || '-'} | ${truncate(incident.title, 40)} | ${incident.status} | ${incident.urgency || '-'} | ${incident.service?.summary || '-'} |`
    );
  }

  return lines.join('\n');
}

/**
 * Format services as Markdown table
 */
function formatServicesTable(services: Service[]): string {
  const lines: string[] = [];
  lines.push('| ID | Name | Status | Escalation Policy |');
  lines.push('|---|---|---|---|');

  for (const service of services) {
    lines.push(
      `| ${service.id} | ${service.name} | ${service.status || '-'} | ${service.escalation_policy?.summary || '-'} |`
    );
  }

  return lines.join('\n');
}

/**
 * Format users as Markdown table
 */
function formatUsersTable(users: User[]): string {
  const lines: string[] = [];
  lines.push('| ID | Name | Email | Role | Time Zone |');
  lines.push('|---|---|---|---|---|');

  for (const user of users) {
    lines.push(
      `| ${user.id} | ${user.name} | ${user.email} | ${user.role || '-'} | ${user.time_zone || '-'} |`
    );
  }

  return lines.join('\n');
}

/**
 * Format teams as Markdown table
 */
function formatTeamsTable(teams: Team[]): string {
  const lines: string[] = [];
  lines.push('| ID | Name | Description |');
  lines.push('|---|---|---|');

  for (const team of teams) {
    lines.push(`| ${team.id} | ${team.name} | ${truncate(team.description || '-', 50)} |`);
  }

  return lines.join('\n');
}

/**
 * Format schedules as Markdown table
 */
function formatSchedulesTable(schedules: Schedule[]): string {
  const lines: string[] = [];
  lines.push('| ID | Name | Time Zone | Description |');
  lines.push('|---|---|---|---|');

  for (const schedule of schedules) {
    lines.push(
      `| ${schedule.id} | ${schedule.name} | ${schedule.time_zone} | ${truncate(schedule.description || '-', 40)} |`
    );
  }

  return lines.join('\n');
}

/**
 * Format escalation policies as Markdown table
 */
function formatEscalationPoliciesTable(policies: EscalationPolicy[]): string {
  const lines: string[] = [];
  lines.push('| ID | Name | # Rules | Loops | Description |');
  lines.push('|---|---|---|---|---|');

  for (const policy of policies) {
    lines.push(
      `| ${policy.id} | ${policy.name} | ${policy.escalation_rules?.length || 0} | ${policy.num_loops || 0} | ${truncate(policy.description || '-', 30)} |`
    );
  }

  return lines.join('\n');
}

/**
 * Format on-calls as Markdown table
 */
function formatOnCallsTable(oncalls: OnCall[]): string {
  const lines: string[] = [];
  lines.push('| User | Schedule | Escalation Policy | Level | Start | End |');
  lines.push('|---|---|---|---|---|---|');

  for (const oncall of oncalls) {
    lines.push(
      `| ${oncall.user?.summary || '-'} | ${oncall.schedule?.summary || '-'} | ${oncall.escalation_policy?.summary || '-'} | ${oncall.escalation_level || '-'} | ${formatDate(oncall.start)} | ${formatDate(oncall.end)} |`
    );
  }

  return lines.join('\n');
}

/**
 * Format alerts as Markdown table
 */
function formatAlertsTable(alerts: Alert[]): string {
  const lines: string[] = [];
  lines.push('| ID | Status | Severity | Service | Created |');
  lines.push('|---|---|---|---|---|');

  for (const alert of alerts) {
    lines.push(
      `| ${alert.id} | ${alert.status} | ${alert.severity || '-'} | ${alert.service?.summary || '-'} | ${formatDate(alert.created_at)} |`
    );
  }

  return lines.join('\n');
}

/**
 * Format a generic array as Markdown table
 */
function formatGenericTable(items: unknown[]): string {
  if (items.length === 0) return '_No items_';

  const first = items[0] as Record<string, unknown>;
  const keys = Object.keys(first).slice(0, 5);

  const lines: string[] = [];
  lines.push(`| ${keys.join(' | ')} |`);
  lines.push(`|${keys.map(() => '---').join('|')}|`);

  for (const item of items) {
    const record = item as Record<string, unknown>;
    const values = keys.map((k) => String(record[k] ?? '-'));
    lines.push(`| ${values.join(' | ')} |`);
  }

  return lines.join('\n');
}

/**
 * Format an array as Markdown
 */
function formatArrayAsMarkdown(data: unknown[], entityType: string): string {
  return formatGenericTable(data);
}

/**
 * Format a single object as Markdown
 */
function formatObjectAsMarkdown(data: Record<string, unknown>, entityType: string): string {
  const lines: string[] = [];
  lines.push(`## ${capitalize(entityType.replace(/s$/, ''))}`);
  lines.push('');

  for (const [key, value] of Object.entries(data)) {
    if (value === null || value === undefined) continue;

    if (typeof value === 'object') {
      lines.push(`**${formatKey(key)}:**`);
      lines.push('```json');
      lines.push(JSON.stringify(value, null, 2));
      lines.push('```');
    } else {
      lines.push(`**${formatKey(key)}:** ${value}`);
    }
  }

  return lines.join('\n');
}

/**
 * Capitalize first letter
 */
function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Format a key for display (snake_case to Title Case)
 */
function formatKey(key: string): string {
  return key
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Truncate a string to a maximum length
 */
function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength - 3) + '...';
}

/**
 * Format a date string
 */
function formatDate(date?: string | null): string {
  if (!date) return '-';
  try {
    return new Date(date).toLocaleString();
  } catch {
    return date;
  }
}
