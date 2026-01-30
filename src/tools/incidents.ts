/**
 * Incident Tools
 *
 * MCP tools for incident management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { PagerDutyClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all incident-related tools
 */
export function registerIncidentTools(server: McpServer, client: PagerDutyClient): void {
  // ===========================================================================
  // List Incidents
  // ===========================================================================
  server.tool(
    'pagerduty_list_incidents',
    `List incidents from PagerDuty with filtering options.

Returns a paginated list of incidents. Supports filtering by status, urgency, service, team, and date range.

Args:
  - statuses: Filter by status (triggered, acknowledged, resolved)
  - urgencies: Filter by urgency (high, low)
  - serviceIds: Filter by service IDs
  - teamIds: Filter by team IDs
  - since: Start of date range (ISO 8601)
  - until: End of date range (ISO 8601)
  - limit: Number of incidents to return (1-100)
  - offset: Pagination offset
  - format: Response format ('json' or 'markdown')

Returns:
  Paginated list of incidents with details.`,
    {
      statuses: z
        .array(z.enum(['triggered', 'acknowledged', 'resolved']))
        .optional()
        .describe('Filter by incident statuses'),
      urgencies: z
        .array(z.enum(['high', 'low']))
        .optional()
        .describe('Filter by urgencies'),
      serviceIds: z.array(z.string()).optional().describe('Filter by service IDs'),
      teamIds: z.array(z.string()).optional().describe('Filter by team IDs'),
      since: z.string().optional().describe('Start of date range (ISO 8601)'),
      until: z.string().optional().describe('End of date range (ISO 8601)'),
      limit: z.number().int().min(1).max(100).default(25).describe('Number of incidents to return'),
      offset: z.number().int().min(0).default(0).describe('Pagination offset'),
      format: z.enum(['json', 'markdown']).default('json').describe('Response format'),
    },
    async ({ statuses, urgencies, serviceIds, teamIds, since, until, limit, offset, format }) => {
      try {
        const result = await client.listIncidents({
          statuses,
          urgencies,
          serviceIds,
          teamIds,
          since,
          until,
          limit,
          offset,
        });
        return formatResponse(result, format, 'incidents');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Incident
  // ===========================================================================
  server.tool(
    'pagerduty_get_incident',
    `Get a single incident by ID.

Args:
  - incidentId: The incident ID
  - format: Response format ('json' or 'markdown')

Returns:
  The incident record with all available fields.`,
    {
      incidentId: z.string().describe('Incident ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ incidentId, format }) => {
      try {
        const incident = await client.getIncident(incidentId);
        return formatResponse(incident, format, 'incident');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Create Incident
  // ===========================================================================
  server.tool(
    'pagerduty_create_incident',
    `Create a new incident in PagerDuty.

Requires X-PagerDuty-From header with a valid email address.

Args:
  - serviceId: Service ID for the incident (required)
  - title: Incident title (required)
  - body: Incident description/details
  - urgency: Incident urgency (high or low)
  - incidentKey: Deduplication key
  - priorityId: Priority ID
  - escalationPolicyId: Override escalation policy
  - assigneeIds: User IDs to assign

Returns:
  The created incident record.`,
    {
      serviceId: z.string().describe('Service ID (required)'),
      title: z.string().describe('Incident title (required)'),
      body: z.string().optional().describe('Incident description'),
      urgency: z.enum(['high', 'low']).optional().describe('Incident urgency'),
      incidentKey: z.string().optional().describe('Deduplication key'),
      priorityId: z.string().optional().describe('Priority ID'),
      escalationPolicyId: z.string().optional().describe('Escalation policy ID'),
      assigneeIds: z.array(z.string()).optional().describe('User IDs to assign'),
    },
    async ({ serviceId, title, body, urgency, incidentKey, priorityId, escalationPolicyId, assigneeIds }) => {
      try {
        const input: Parameters<typeof client.createIncident>[0] = {
          type: 'incident',
          title,
          service: { id: serviceId, type: 'service_reference' },
        };

        if (body) input.body = { type: 'incident_body', details: body };
        if (urgency) input.urgency = urgency;
        if (incidentKey) input.incident_key = incidentKey;
        if (priorityId) input.priority = { id: priorityId, type: 'priority_reference' };
        if (escalationPolicyId) {
          input.escalation_policy = { id: escalationPolicyId, type: 'escalation_policy_reference' };
        }
        if (assigneeIds?.length) {
          input.assignments = assigneeIds.map((id) => ({
            assignee: { id, type: 'user_reference' },
          }));
        }

        const incident = await client.createIncident(input);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Incident created', incident }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Acknowledge Incident
  // ===========================================================================
  server.tool(
    'pagerduty_acknowledge_incident',
    `Acknowledge an incident.

Requires X-PagerDuty-From header with a valid email address.

Args:
  - incidentId: The incident ID to acknowledge

Returns:
  The updated incident.`,
    {
      incidentId: z.string().describe('Incident ID to acknowledge'),
    },
    async ({ incidentId }) => {
      try {
        const incident = await client.acknowledgeIncident(incidentId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Incident acknowledged', incident }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Resolve Incident
  // ===========================================================================
  server.tool(
    'pagerduty_resolve_incident',
    `Resolve an incident.

Requires X-PagerDuty-From header with a valid email address.

Args:
  - incidentId: The incident ID to resolve
  - resolution: Resolution notes

Returns:
  The updated incident.`,
    {
      incidentId: z.string().describe('Incident ID to resolve'),
      resolution: z.string().optional().describe('Resolution notes'),
    },
    async ({ incidentId, resolution }) => {
      try {
        const incident = await client.resolveIncident(incidentId, resolution);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Incident resolved', incident }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Snooze Incident
  // ===========================================================================
  server.tool(
    'pagerduty_snooze_incident',
    `Snooze an incident for a specified duration.

Requires X-PagerDuty-From header with a valid email address.

Args:
  - incidentId: The incident ID to snooze
  - durationSeconds: Duration to snooze in seconds

Returns:
  The updated incident.`,
    {
      incidentId: z.string().describe('Incident ID to snooze'),
      durationSeconds: z.number().int().min(60).describe('Duration to snooze in seconds'),
    },
    async ({ incidentId, durationSeconds }) => {
      try {
        const incident = await client.snoozeIncident(incidentId, durationSeconds);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Incident snoozed', incident }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Merge Incidents
  // ===========================================================================
  server.tool(
    'pagerduty_merge_incidents',
    `Merge multiple incidents into one.

Requires X-PagerDuty-From header with a valid email address.

Args:
  - targetIncidentId: The incident to merge into
  - sourceIncidentIds: Incidents to merge from

Returns:
  The merged incident.`,
    {
      targetIncidentId: z.string().describe('Target incident ID'),
      sourceIncidentIds: z.array(z.string()).min(1).describe('Source incident IDs to merge'),
    },
    async ({ targetIncidentId, sourceIncidentIds }) => {
      try {
        const incident = await client.mergeIncidents(targetIncidentId, sourceIncidentIds);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Incidents merged', incident }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Update Incident
  // ===========================================================================
  server.tool(
    'pagerduty_update_incident',
    `Update an incident's properties.

Requires X-PagerDuty-From header with a valid email address.

Args:
  - incidentId: The incident ID to update
  - title: New title
  - urgency: New urgency (high or low)
  - priorityId: New priority ID
  - escalationLevel: Escalation level
  - escalationPolicyId: New escalation policy ID
  - assigneeIds: New assignee user IDs

Returns:
  The updated incident.`,
    {
      incidentId: z.string().describe('Incident ID to update'),
      title: z.string().optional().describe('New title'),
      urgency: z.enum(['high', 'low']).optional().describe('New urgency'),
      priorityId: z.string().optional().describe('New priority ID'),
      escalationLevel: z.number().int().optional().describe('Escalation level'),
      escalationPolicyId: z.string().optional().describe('New escalation policy ID'),
      assigneeIds: z.array(z.string()).optional().describe('New assignee user IDs'),
    },
    async ({ incidentId, title, urgency, priorityId, escalationLevel, escalationPolicyId, assigneeIds }) => {
      try {
        const input: Parameters<typeof client.updateIncident>[1] = {
          type: 'incident_reference',
        };

        if (title) input.title = title;
        if (urgency) input.urgency = urgency;
        if (priorityId) input.priority = { id: priorityId, type: 'priority_reference' };
        if (escalationLevel !== undefined) input.escalation_level = escalationLevel;
        if (escalationPolicyId) {
          input.escalation_policy = { id: escalationPolicyId, type: 'escalation_policy_reference' };
        }
        if (assigneeIds?.length) {
          input.assignments = assigneeIds.map((id) => ({
            assignee: { id, type: 'user_reference' },
          }));
        }

        const incident = await client.updateIncident(incidentId, input);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Incident updated', incident }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // List Incident Alerts
  // ===========================================================================
  server.tool(
    'pagerduty_list_incident_alerts',
    `List alerts for an incident.

Args:
  - incidentId: The incident ID
  - limit: Number of alerts to return
  - offset: Pagination offset
  - format: Response format

Returns:
  Paginated list of alerts.`,
    {
      incidentId: z.string().describe('Incident ID'),
      limit: z.number().int().min(1).max(100).default(25),
      offset: z.number().int().min(0).default(0),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ incidentId, limit, offset, format }) => {
      try {
        const result = await client.listIncidentAlerts(incidentId, { limit, offset });
        return formatResponse(result, format, 'alerts');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // List Incident Log Entries
  // ===========================================================================
  server.tool(
    'pagerduty_list_incident_log_entries',
    `List log entries for an incident.

Args:
  - incidentId: The incident ID
  - limit: Number of log entries to return
  - offset: Pagination offset
  - format: Response format

Returns:
  Paginated list of log entries.`,
    {
      incidentId: z.string().describe('Incident ID'),
      limit: z.number().int().min(1).max(100).default(25),
      offset: z.number().int().min(0).default(0),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ incidentId, limit, offset, format }) => {
      try {
        const result = await client.listIncidentLogEntries(incidentId, { limit, offset });
        return formatResponse(result, format, 'log_entries');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // List Incident Notes
  // ===========================================================================
  server.tool(
    'pagerduty_list_incident_notes',
    `List notes for an incident.

Args:
  - incidentId: The incident ID
  - format: Response format

Returns:
  List of incident notes.`,
    {
      incidentId: z.string().describe('Incident ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ incidentId, format }) => {
      try {
        const notes = await client.listIncidentNotes(incidentId);
        return formatResponse({ items: notes, count: notes.length, hasMore: false }, format, 'notes');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Add Incident Note
  // ===========================================================================
  server.tool(
    'pagerduty_add_incident_note',
    `Add a note to an incident.

Requires X-PagerDuty-From header with a valid email address.

Args:
  - incidentId: The incident ID
  - content: Note content

Returns:
  The created note.`,
    {
      incidentId: z.string().describe('Incident ID'),
      content: z.string().describe('Note content'),
    },
    async ({ incidentId, content }) => {
      try {
        const note = await client.addIncidentNote(incidentId, content);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Note added', note }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
