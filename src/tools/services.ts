/**
 * Service Tools
 *
 * MCP tools for service management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { PagerDutyClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all service-related tools
 */
export function registerServiceTools(server: McpServer, client: PagerDutyClient): void {
  // ===========================================================================
  // List Services
  // ===========================================================================
  server.tool(
    'pagerduty_list_services',
    `List services from PagerDuty with optional filtering.

Args:
  - teamIds: Filter by team IDs
  - query: Search query string
  - include: Additional data to include (escalation_policies, teams, integrations)
  - limit: Number of services to return (1-100)
  - offset: Pagination offset
  - format: Response format ('json' or 'markdown')

Returns:
  Paginated list of services.`,
    {
      teamIds: z.array(z.string()).optional().describe('Filter by team IDs'),
      query: z.string().optional().describe('Search query'),
      include: z
        .array(z.enum(['escalation_policies', 'teams', 'integrations']))
        .optional()
        .describe('Additional data to include'),
      limit: z.number().int().min(1).max(100).default(25),
      offset: z.number().int().min(0).default(0),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ teamIds, query, include, limit, offset, format }) => {
      try {
        const result = await client.listServices({ teamIds, query, include, limit, offset });
        return formatResponse(result, format, 'services');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Service
  // ===========================================================================
  server.tool(
    'pagerduty_get_service',
    `Get a single service by ID.

Args:
  - serviceId: The service ID
  - include: Additional data to include (escalation_policies, teams, integrations)
  - format: Response format

Returns:
  The service record with all available fields.`,
    {
      serviceId: z.string().describe('Service ID'),
      include: z
        .array(z.enum(['escalation_policies', 'teams', 'integrations']))
        .optional()
        .describe('Additional data to include'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ serviceId, include, format }) => {
      try {
        const service = await client.getService(serviceId, include);
        return formatResponse(service, format, 'service');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Create Service
  // ===========================================================================
  server.tool(
    'pagerduty_create_service',
    `Create a new service in PagerDuty.

Args:
  - name: Service name (required)
  - description: Service description
  - escalationPolicyId: Escalation policy ID (required)
  - autoResolveTimeout: Auto-resolve timeout in seconds (null to disable)
  - acknowledgementTimeout: Acknowledgement timeout in seconds (null to disable)
  - alertCreation: Alert creation setting

Returns:
  The created service.`,
    {
      name: z.string().describe('Service name'),
      description: z.string().optional().describe('Service description'),
      escalationPolicyId: z.string().describe('Escalation policy ID'),
      autoResolveTimeout: z.number().nullable().optional().describe('Auto-resolve timeout in seconds'),
      acknowledgementTimeout: z.number().nullable().optional().describe('Acknowledgement timeout in seconds'),
      alertCreation: z
        .enum(['create_incidents', 'create_alerts_and_incidents'])
        .optional()
        .describe('Alert creation setting'),
    },
    async ({ name, description, escalationPolicyId, autoResolveTimeout, acknowledgementTimeout, alertCreation }) => {
      try {
        const service = await client.createService({
          name,
          description,
          escalation_policy: { id: escalationPolicyId, type: 'escalation_policy_reference' },
          auto_resolve_timeout: autoResolveTimeout,
          acknowledgement_timeout: acknowledgementTimeout,
          alert_creation: alertCreation,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Service created', service }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Update Service
  // ===========================================================================
  server.tool(
    'pagerduty_update_service',
    `Update an existing service.

Args:
  - serviceId: Service ID to update
  - name: New name
  - description: New description
  - escalationPolicyId: New escalation policy ID
  - status: New status (active or disabled)
  - autoResolveTimeout: Auto-resolve timeout in seconds
  - acknowledgementTimeout: Acknowledgement timeout in seconds

Returns:
  The updated service.`,
    {
      serviceId: z.string().describe('Service ID to update'),
      name: z.string().optional().describe('New name'),
      description: z.string().optional().describe('New description'),
      escalationPolicyId: z.string().optional().describe('New escalation policy ID'),
      status: z.enum(['active', 'disabled']).optional().describe('New status'),
      autoResolveTimeout: z.number().nullable().optional().describe('Auto-resolve timeout'),
      acknowledgementTimeout: z.number().nullable().optional().describe('Acknowledgement timeout'),
    },
    async ({ serviceId, name, description, escalationPolicyId, status, autoResolveTimeout, acknowledgementTimeout }) => {
      try {
        const input: Parameters<typeof client.updateService>[1] = {};
        if (name) input.name = name;
        if (description !== undefined) input.description = description;
        if (escalationPolicyId) {
          input.escalation_policy = { id: escalationPolicyId, type: 'escalation_policy_reference' };
        }
        if (status) input.status = status;
        if (autoResolveTimeout !== undefined) input.auto_resolve_timeout = autoResolveTimeout;
        if (acknowledgementTimeout !== undefined) input.acknowledgement_timeout = acknowledgementTimeout;

        const service = await client.updateService(serviceId, input);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Service updated', service }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Delete Service
  // ===========================================================================
  server.tool(
    'pagerduty_delete_service',
    `Delete a service.

Args:
  - serviceId: Service ID to delete

Returns:
  Confirmation of deletion.`,
    {
      serviceId: z.string().describe('Service ID to delete'),
    },
    async ({ serviceId }) => {
      try {
        await client.deleteService(serviceId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `Service ${serviceId} deleted` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
