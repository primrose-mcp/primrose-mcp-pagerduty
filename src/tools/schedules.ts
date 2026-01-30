/**
 * Schedule Tools
 *
 * MCP tools for schedule management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { PagerDutyClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all schedule-related tools
 */
export function registerScheduleTools(server: McpServer, client: PagerDutyClient): void {
  // ===========================================================================
  // List Schedules
  // ===========================================================================
  server.tool(
    'pagerduty_list_schedules',
    `List schedules from PagerDuty.

Args:
  - query: Search query string
  - include: Additional data to include (schedule_layers, final_schedule, override_subschedule)
  - limit: Number of schedules to return (1-100)
  - offset: Pagination offset
  - format: Response format

Returns:
  Paginated list of schedules.`,
    {
      query: z.string().optional().describe('Search query'),
      include: z
        .array(z.enum(['schedule_layers', 'final_schedule', 'override_subschedule']))
        .optional()
        .describe('Additional data to include'),
      limit: z.number().int().min(1).max(100).default(25),
      offset: z.number().int().min(0).default(0),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ query, include, limit, offset, format }) => {
      try {
        const result = await client.listSchedules({ query, include, limit, offset });
        return formatResponse(result, format, 'schedules');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Schedule
  // ===========================================================================
  server.tool(
    'pagerduty_get_schedule',
    `Get a single schedule by ID with rendered schedule entries.

Args:
  - scheduleId: The schedule ID
  - since: Start of time range (ISO 8601)
  - until: End of time range (ISO 8601)
  - timeZone: Time zone for rendering
  - format: Response format

Returns:
  The schedule with rendered entries.`,
    {
      scheduleId: z.string().describe('Schedule ID'),
      since: z.string().optional().describe('Start of time range (ISO 8601)'),
      until: z.string().optional().describe('End of time range (ISO 8601)'),
      timeZone: z.string().optional().describe('Time zone for rendering'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ scheduleId, since, until, timeZone, format }) => {
      try {
        const schedule = await client.getSchedule(scheduleId, since, until, timeZone);
        return formatResponse(schedule, format, 'schedule');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Create Schedule
  // ===========================================================================
  server.tool(
    'pagerduty_create_schedule',
    `Create a new schedule.

Args:
  - name: Schedule name (required)
  - description: Schedule description
  - timeZone: Schedule time zone (required)
  - scheduleLayers: Array of schedule layers (required)
    Each layer has:
    - start: Layer start time (ISO 8601)
    - rotationVirtualStart: Rotation reference point
    - rotationTurnLengthSeconds: Rotation period in seconds
    - users: Array of user references

Returns:
  The created schedule.`,
    {
      name: z.string().describe('Schedule name'),
      description: z.string().optional().describe('Schedule description'),
      timeZone: z.string().describe('Schedule time zone'),
      scheduleLayers: z
        .array(
          z.object({
            name: z.string().optional().describe('Layer name'),
            start: z.string().describe('Layer start time (ISO 8601)'),
            rotationVirtualStart: z.string().describe('Rotation reference point'),
            rotationTurnLengthSeconds: z.number().int().describe('Rotation period in seconds'),
            users: z
              .array(
                z.object({
                  userId: z.string().describe('User ID'),
                })
              )
              .min(1)
              .describe('Users in rotation'),
          })
        )
        .min(1)
        .describe('Schedule layers'),
    },
    async ({ name, description, timeZone, scheduleLayers }) => {
      try {
        const schedule = await client.createSchedule({
          name,
          description,
          time_zone: timeZone,
          schedule_layers: scheduleLayers.map((layer) => ({
            name: layer.name,
            start: layer.start,
            rotation_virtual_start: layer.rotationVirtualStart,
            rotation_turn_length_seconds: layer.rotationTurnLengthSeconds,
            users: layer.users.map((u) => ({
              user: { id: u.userId, type: 'user_reference' as const },
            })),
          })),
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Schedule created', schedule }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Delete Schedule
  // ===========================================================================
  server.tool(
    'pagerduty_delete_schedule',
    `Delete a schedule.

Args:
  - scheduleId: Schedule ID to delete

Returns:
  Confirmation of deletion.`,
    {
      scheduleId: z.string().describe('Schedule ID to delete'),
    },
    async ({ scheduleId }) => {
      try {
        await client.deleteSchedule(scheduleId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `Schedule ${scheduleId} deleted` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // List Schedule Overrides
  // ===========================================================================
  server.tool(
    'pagerduty_list_schedule_overrides',
    `List overrides for a schedule within a time range.

Args:
  - scheduleId: The schedule ID
  - since: Start of time range (ISO 8601, required)
  - until: End of time range (ISO 8601, required)
  - format: Response format

Returns:
  List of schedule overrides.`,
    {
      scheduleId: z.string().describe('Schedule ID'),
      since: z.string().describe('Start of time range (ISO 8601)'),
      until: z.string().describe('End of time range (ISO 8601)'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ scheduleId, since, until, format }) => {
      try {
        const overrides = await client.listScheduleOverrides(scheduleId, since, until);
        return formatResponse(
          { items: overrides, count: overrides.length, hasMore: false },
          format,
          'overrides'
        );
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Create Schedule Override
  // ===========================================================================
  server.tool(
    'pagerduty_create_schedule_override',
    `Create an override for a schedule.

Args:
  - scheduleId: The schedule ID
  - userId: User ID who will be on-call during the override
  - start: Override start time (ISO 8601)
  - end: Override end time (ISO 8601)

Returns:
  The created override.`,
    {
      scheduleId: z.string().describe('Schedule ID'),
      userId: z.string().describe('User ID for the override'),
      start: z.string().describe('Override start time (ISO 8601)'),
      end: z.string().describe('Override end time (ISO 8601)'),
    },
    async ({ scheduleId, userId, start, end }) => {
      try {
        const override = await client.createScheduleOverride(scheduleId, {
          start,
          end,
          user: { id: userId, type: 'user_reference' },
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Schedule override created', override }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Delete Schedule Override
  // ===========================================================================
  server.tool(
    'pagerduty_delete_schedule_override',
    `Delete a schedule override.

Args:
  - scheduleId: The schedule ID
  - overrideId: Override ID to delete

Returns:
  Confirmation of deletion.`,
    {
      scheduleId: z.string().describe('Schedule ID'),
      overrideId: z.string().describe('Override ID to delete'),
    },
    async ({ scheduleId, overrideId }) => {
      try {
        await client.deleteScheduleOverride(scheduleId, overrideId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `Override ${overrideId} deleted` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
