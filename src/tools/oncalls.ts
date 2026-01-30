/**
 * On-Call Tools
 *
 * MCP tools for on-call management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { PagerDutyClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all on-call-related tools
 */
export function registerOnCallTools(server: McpServer, client: PagerDutyClient): void {
  // ===========================================================================
  // List On-Calls
  // ===========================================================================
  server.tool(
    'pagerduty_list_oncalls',
    `List current on-call entries.

Returns who is currently on-call for schedules and escalation policies.

Args:
  - scheduleIds: Filter by schedule IDs
  - userIds: Filter by user IDs
  - escalationPolicyIds: Filter by escalation policy IDs
  - since: Start of time range (ISO 8601)
  - until: End of time range (ISO 8601)
  - earliest: Return only the earliest on-call for each escalation policy
  - include: Additional data to include (escalation_policies, schedules, users)
  - limit: Number of entries to return (1-100)
  - offset: Pagination offset
  - format: Response format

Returns:
  Paginated list of on-call entries.`,
    {
      scheduleIds: z.array(z.string()).optional().describe('Filter by schedule IDs'),
      userIds: z.array(z.string()).optional().describe('Filter by user IDs'),
      escalationPolicyIds: z.array(z.string()).optional().describe('Filter by escalation policy IDs'),
      since: z.string().optional().describe('Start of time range (ISO 8601)'),
      until: z.string().optional().describe('End of time range (ISO 8601)'),
      earliest: z.boolean().optional().describe('Return only earliest on-call per policy'),
      include: z
        .array(z.enum(['escalation_policies', 'schedules', 'users']))
        .optional()
        .describe('Additional data to include'),
      limit: z.number().int().min(1).max(100).default(25),
      offset: z.number().int().min(0).default(0),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ scheduleIds, userIds, escalationPolicyIds, since, until, earliest, include, limit, offset, format }) => {
      try {
        const result = await client.listOnCalls({
          scheduleIds,
          userIds,
          escalationPolicyIds,
          since,
          until,
          earliest,
          include,
          limit,
          offset,
        });
        return formatResponse(result, format, 'oncalls');
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
