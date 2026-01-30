/**
 * Escalation Policy Tools
 *
 * MCP tools for escalation policy management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { PagerDutyClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all escalation policy-related tools
 */
export function registerEscalationPolicyTools(server: McpServer, client: PagerDutyClient): void {
  // ===========================================================================
  // List Escalation Policies
  // ===========================================================================
  server.tool(
    'pagerduty_list_escalation_policies',
    `List escalation policies from PagerDuty.

Args:
  - teamIds: Filter by team IDs
  - userIds: Filter by user IDs
  - query: Search query string
  - include: Additional data to include (services, teams, targets)
  - limit: Number of policies to return (1-100)
  - offset: Pagination offset
  - format: Response format

Returns:
  Paginated list of escalation policies.`,
    {
      teamIds: z.array(z.string()).optional().describe('Filter by team IDs'),
      userIds: z.array(z.string()).optional().describe('Filter by user IDs'),
      query: z.string().optional().describe('Search query'),
      include: z
        .array(z.enum(['services', 'teams', 'targets']))
        .optional()
        .describe('Additional data to include'),
      limit: z.number().int().min(1).max(100).default(25),
      offset: z.number().int().min(0).default(0),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ teamIds, userIds, query, include, limit, offset, format }) => {
      try {
        const result = await client.listEscalationPolicies({
          teamIds,
          userIds,
          query,
          include,
          limit,
          offset,
        });
        return formatResponse(result, format, 'escalation_policies');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Escalation Policy
  // ===========================================================================
  server.tool(
    'pagerduty_get_escalation_policy',
    `Get a single escalation policy by ID.

Args:
  - policyId: The escalation policy ID
  - include: Additional data to include (services, teams, targets)
  - format: Response format

Returns:
  The escalation policy with all details.`,
    {
      policyId: z.string().describe('Escalation policy ID'),
      include: z
        .array(z.enum(['services', 'teams', 'targets']))
        .optional()
        .describe('Additional data to include'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ policyId, include, format }) => {
      try {
        const policy = await client.getEscalationPolicy(policyId, include);
        return formatResponse(policy, format, 'escalation_policy');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Create Escalation Policy
  // ===========================================================================
  server.tool(
    'pagerduty_create_escalation_policy',
    `Create a new escalation policy.

Args:
  - name: Policy name (required)
  - description: Policy description
  - numLoops: Number of times to loop through the rules (0-9)
  - onCallHandoffNotifications: When to send handoff notifications
  - escalationRules: Array of escalation rules (required)
    Each rule has:
    - escalationDelayInMinutes: Delay before escalating
    - targets: Array of targets (users or schedules)

Returns:
  The created escalation policy.`,
    {
      name: z.string().describe('Policy name'),
      description: z.string().optional().describe('Policy description'),
      numLoops: z.number().int().min(0).max(9).optional().describe('Number of loops'),
      onCallHandoffNotifications: z
        .enum(['if_has_services', 'always'])
        .optional()
        .describe('Handoff notification setting'),
      escalationRules: z
        .array(
          z.object({
            escalationDelayInMinutes: z.number().int().min(0).describe('Delay in minutes'),
            targets: z
              .array(
                z.object({
                  id: z.string().describe('Target ID'),
                  type: z
                    .enum(['user_reference', 'schedule_reference'])
                    .describe('Target type'),
                })
              )
              .min(1)
              .describe('Escalation targets'),
          })
        )
        .min(1)
        .describe('Escalation rules'),
    },
    async ({ name, description, numLoops, onCallHandoffNotifications, escalationRules }) => {
      try {
        const policy = await client.createEscalationPolicy({
          name,
          description,
          num_loops: numLoops,
          on_call_handoff_notifications: onCallHandoffNotifications,
          escalation_rules: escalationRules.map((rule) => ({
            escalation_delay_in_minutes: rule.escalationDelayInMinutes,
            targets: rule.targets,
          })),
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Escalation policy created', policy }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Update Escalation Policy
  // ===========================================================================
  server.tool(
    'pagerduty_update_escalation_policy',
    `Update an existing escalation policy.

Args:
  - policyId: Policy ID to update
  - name: New name
  - description: New description
  - numLoops: New number of loops
  - onCallHandoffNotifications: New handoff notification setting
  - escalationRules: New escalation rules

Returns:
  The updated escalation policy.`,
    {
      policyId: z.string().describe('Policy ID to update'),
      name: z.string().optional().describe('New name'),
      description: z.string().optional().describe('New description'),
      numLoops: z.number().int().min(0).max(9).optional().describe('Number of loops'),
      onCallHandoffNotifications: z
        .enum(['if_has_services', 'always'])
        .optional()
        .describe('Handoff notification setting'),
      escalationRules: z
        .array(
          z.object({
            escalationDelayInMinutes: z.number().int().min(0),
            targets: z.array(
              z.object({
                id: z.string(),
                type: z.enum(['user_reference', 'schedule_reference']),
              })
            ),
          })
        )
        .optional()
        .describe('New escalation rules'),
    },
    async ({ policyId, name, description, numLoops, onCallHandoffNotifications, escalationRules }) => {
      try {
        const input: Parameters<typeof client.updateEscalationPolicy>[1] = {};
        if (name) input.name = name;
        if (description !== undefined) input.description = description;
        if (numLoops !== undefined) input.num_loops = numLoops;
        if (onCallHandoffNotifications) input.on_call_handoff_notifications = onCallHandoffNotifications;
        if (escalationRules) {
          input.escalation_rules = escalationRules.map((rule) => ({
            escalation_delay_in_minutes: rule.escalationDelayInMinutes,
            targets: rule.targets,
          }));
        }

        const policy = await client.updateEscalationPolicy(policyId, input);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Escalation policy updated', policy }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Delete Escalation Policy
  // ===========================================================================
  server.tool(
    'pagerduty_delete_escalation_policy',
    `Delete an escalation policy.

Args:
  - policyId: Policy ID to delete

Returns:
  Confirmation of deletion.`,
    {
      policyId: z.string().describe('Policy ID to delete'),
    },
    async ({ policyId }) => {
      try {
        await client.deleteEscalationPolicy(policyId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `Escalation policy ${policyId} deleted` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
