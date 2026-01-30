/**
 * Other Tools
 *
 * MCP tools for priorities, vendors, log entries, addons, maintenance windows,
 * extensions, response plays, tags, business services, and analytics.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { PagerDutyClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register miscellaneous tools
 */
export function registerOtherTools(server: McpServer, client: PagerDutyClient): void {
  // ===========================================================================
  // Abilities
  // ===========================================================================
  server.tool(
    'pagerduty_list_abilities',
    `List abilities/features available for the account.

Returns:
  List of ability names (e.g., 'teams', 'read_only_users', 'service_support_hours').`,
    {},
    async () => {
      try {
        const abilities = await client.listAbilities();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ abilities }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'pagerduty_test_ability',
    `Test if an ability/feature is available for the account.

Args:
  - ability: The ability name to test

Returns:
  Whether the ability is available.`,
    {
      ability: z.string().describe('Ability name to test'),
    },
    async ({ ability }) => {
      try {
        const available = await client.testAbility(ability);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ ability, available }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Priorities
  // ===========================================================================
  server.tool(
    'pagerduty_list_priorities',
    `List incident priorities defined in PagerDuty.

Returns:
  List of priorities with their IDs, names, and colors.`,
    {
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ format }) => {
      try {
        const priorities = await client.listPriorities();
        return formatResponse(
          { items: priorities, count: priorities.length, hasMore: false },
          format,
          'priorities'
        );
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Vendors
  // ===========================================================================
  server.tool(
    'pagerduty_list_vendors',
    `List integration vendors available in PagerDuty.

Args:
  - limit: Number of vendors to return
  - offset: Pagination offset
  - format: Response format

Returns:
  Paginated list of vendors.`,
    {
      limit: z.number().int().min(1).max(100).default(25),
      offset: z.number().int().min(0).default(0),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ limit, offset, format }) => {
      try {
        const result = await client.listVendors({ limit, offset });
        return formatResponse(result, format, 'vendors');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'pagerduty_get_vendor',
    `Get a single vendor by ID.

Args:
  - vendorId: The vendor ID
  - format: Response format

Returns:
  The vendor details.`,
    {
      vendorId: z.string().describe('Vendor ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ vendorId, format }) => {
      try {
        const vendor = await client.getVendor(vendorId);
        return formatResponse(vendor, format, 'vendor');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Log Entries
  // ===========================================================================
  server.tool(
    'pagerduty_list_log_entries',
    `List log entries from PagerDuty.

Args:
  - since: Start of time range (ISO 8601)
  - until: End of time range (ISO 8601)
  - isOverview: Return overview entries only
  - include: Additional data to include (incidents, services, channels, teams)
  - timeZone: Time zone for rendering
  - limit: Number of entries to return
  - offset: Pagination offset
  - format: Response format

Returns:
  Paginated list of log entries.`,
    {
      since: z.string().optional().describe('Start of time range (ISO 8601)'),
      until: z.string().optional().describe('End of time range (ISO 8601)'),
      isOverview: z.boolean().optional().describe('Return overview entries only'),
      include: z
        .array(z.enum(['incidents', 'services', 'channels', 'teams']))
        .optional()
        .describe('Additional data to include'),
      timeZone: z.string().optional().describe('Time zone for rendering'),
      limit: z.number().int().min(1).max(100).default(25),
      offset: z.number().int().min(0).default(0),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ since, until, isOverview, include, timeZone, limit, offset, format }) => {
      try {
        const result = await client.listLogEntries({
          since,
          until,
          isOverview,
          include,
          timeZone,
          limit,
          offset,
        });
        return formatResponse(result, format, 'log_entries');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'pagerduty_get_log_entry',
    `Get a single log entry by ID.

Args:
  - logEntryId: The log entry ID
  - format: Response format

Returns:
  The log entry details.`,
    {
      logEntryId: z.string().describe('Log entry ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ logEntryId, format }) => {
      try {
        const logEntry = await client.getLogEntry(logEntryId);
        return formatResponse(logEntry, format, 'log_entry');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Addons
  // ===========================================================================
  server.tool(
    'pagerduty_list_addons',
    `List installed add-ons.

Args:
  - limit: Number of add-ons to return
  - offset: Pagination offset
  - format: Response format

Returns:
  Paginated list of add-ons.`,
    {
      limit: z.number().int().min(1).max(100).default(25),
      offset: z.number().int().min(0).default(0),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ limit, offset, format }) => {
      try {
        const result = await client.listAddons({ limit, offset });
        return formatResponse(result, format, 'addons');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Maintenance Windows
  // ===========================================================================
  server.tool(
    'pagerduty_list_maintenance_windows',
    `List maintenance windows.

Args:
  - serviceIds: Filter by service IDs
  - teamIds: Filter by team IDs
  - filter: Filter by status (past, future, ongoing, all)
  - query: Search query
  - include: Additional data to include (services, teams)
  - limit: Number of windows to return
  - offset: Pagination offset
  - format: Response format

Returns:
  Paginated list of maintenance windows.`,
    {
      serviceIds: z.array(z.string()).optional().describe('Filter by service IDs'),
      teamIds: z.array(z.string()).optional().describe('Filter by team IDs'),
      filter: z.enum(['past', 'future', 'ongoing', 'all']).optional().describe('Filter by status'),
      query: z.string().optional().describe('Search query'),
      include: z.array(z.enum(['services', 'teams'])).optional().describe('Additional data to include'),
      limit: z.number().int().min(1).max(100).default(25),
      offset: z.number().int().min(0).default(0),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ serviceIds, teamIds, filter, query, include, limit, offset, format }) => {
      try {
        const result = await client.listMaintenanceWindows({
          serviceIds,
          teamIds,
          filter,
          query,
          include,
          limit,
          offset,
        });
        return formatResponse(result, format, 'maintenance_windows');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'pagerduty_get_maintenance_window',
    `Get a single maintenance window by ID.

Args:
  - windowId: The maintenance window ID
  - format: Response format

Returns:
  The maintenance window details.`,
    {
      windowId: z.string().describe('Maintenance window ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ windowId, format }) => {
      try {
        const window = await client.getMaintenanceWindow(windowId);
        return formatResponse(window, format, 'maintenance_window');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'pagerduty_create_maintenance_window',
    `Create a maintenance window.

Requires X-PagerDuty-From header.

Args:
  - startTime: Start time (ISO 8601)
  - endTime: End time (ISO 8601)
  - description: Description
  - serviceIds: Service IDs to include (required)

Returns:
  The created maintenance window.`,
    {
      startTime: z.string().describe('Start time (ISO 8601)'),
      endTime: z.string().describe('End time (ISO 8601)'),
      description: z.string().optional().describe('Description'),
      serviceIds: z.array(z.string()).min(1).describe('Service IDs to include'),
    },
    async ({ startTime, endTime, description, serviceIds }) => {
      try {
        const window = await client.createMaintenanceWindow({
          type: 'maintenance_window',
          start_time: startTime,
          end_time: endTime,
          description,
          services: serviceIds.map((id) => ({ id, type: 'service_reference' })),
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Maintenance window created', window }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'pagerduty_delete_maintenance_window',
    `Delete a maintenance window.

Args:
  - windowId: Maintenance window ID to delete

Returns:
  Confirmation of deletion.`,
    {
      windowId: z.string().describe('Maintenance window ID to delete'),
    },
    async ({ windowId }) => {
      try {
        await client.deleteMaintenanceWindow(windowId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `Maintenance window ${windowId} deleted` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Extensions
  // ===========================================================================
  server.tool(
    'pagerduty_list_extensions',
    `List extensions.

Args:
  - limit: Number of extensions to return
  - offset: Pagination offset
  - format: Response format

Returns:
  Paginated list of extensions.`,
    {
      limit: z.number().int().min(1).max(100).default(25),
      offset: z.number().int().min(0).default(0),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ limit, offset, format }) => {
      try {
        const result = await client.listExtensions({ limit, offset });
        return formatResponse(result, format, 'extensions');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'pagerduty_get_extension',
    `Get a single extension by ID.

Args:
  - extensionId: The extension ID
  - format: Response format

Returns:
  The extension details.`,
    {
      extensionId: z.string().describe('Extension ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ extensionId, format }) => {
      try {
        const extension = await client.getExtension(extensionId);
        return formatResponse(extension, format, 'extension');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Response Plays
  // ===========================================================================
  server.tool(
    'pagerduty_list_response_plays',
    `List response plays.

Requires X-PagerDuty-From header.

Args:
  - format: Response format

Returns:
  List of response plays.`,
    {
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ format }) => {
      try {
        const plays = await client.listResponsePlays();
        return formatResponse(
          { items: plays, count: plays.length, hasMore: false },
          format,
          'response_plays'
        );
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'pagerduty_run_response_play',
    `Run a response play on an incident.

Requires X-PagerDuty-From header.

Args:
  - responsePlayId: The response play ID
  - incidentId: The incident ID to run the play on

Returns:
  Confirmation that the play was run.`,
    {
      responsePlayId: z.string().describe('Response play ID'),
      incidentId: z.string().describe('Incident ID'),
    },
    async ({ responsePlayId, incidentId }) => {
      try {
        await client.runResponsePlay(responsePlayId, incidentId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                message: `Response play ${responsePlayId} run on incident ${incidentId}`,
              }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Tags
  // ===========================================================================
  server.tool(
    'pagerduty_list_tags',
    `List tags.

Args:
  - limit: Number of tags to return
  - offset: Pagination offset
  - format: Response format

Returns:
  Paginated list of tags.`,
    {
      limit: z.number().int().min(1).max(100).default(25),
      offset: z.number().int().min(0).default(0),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ limit, offset, format }) => {
      try {
        const result = await client.listTags({ limit, offset });
        return formatResponse(result, format, 'tags');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'pagerduty_create_tag',
    `Create a tag.

Args:
  - label: Tag label

Returns:
  The created tag.`,
    {
      label: z.string().describe('Tag label'),
    },
    async ({ label }) => {
      try {
        const tag = await client.createTag(label);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Tag created', tag }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'pagerduty_delete_tag',
    `Delete a tag.

Args:
  - tagId: Tag ID to delete

Returns:
  Confirmation of deletion.`,
    {
      tagId: z.string().describe('Tag ID to delete'),
    },
    async ({ tagId }) => {
      try {
        await client.deleteTag(tagId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `Tag ${tagId} deleted` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Business Services
  // ===========================================================================
  server.tool(
    'pagerduty_list_business_services',
    `List business services.

Args:
  - limit: Number of business services to return
  - offset: Pagination offset
  - format: Response format

Returns:
  Paginated list of business services.`,
    {
      limit: z.number().int().min(1).max(100).default(25),
      offset: z.number().int().min(0).default(0),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ limit, offset, format }) => {
      try {
        const result = await client.listBusinessServices({ limit, offset });
        return formatResponse(result, format, 'business_services');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'pagerduty_get_business_service',
    `Get a single business service by ID.

Args:
  - businessServiceId: The business service ID
  - format: Response format

Returns:
  The business service details.`,
    {
      businessServiceId: z.string().describe('Business service ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ businessServiceId, format }) => {
      try {
        const businessService = await client.getBusinessService(businessServiceId);
        return formatResponse(businessService, format, 'business_service');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'pagerduty_create_business_service',
    `Create a business service.

Args:
  - name: Business service name (required)
  - description: Description
  - pointOfContact: Point of contact
  - teamId: Owning team ID

Returns:
  The created business service.`,
    {
      name: z.string().describe('Business service name'),
      description: z.string().optional().describe('Description'),
      pointOfContact: z.string().optional().describe('Point of contact'),
      teamId: z.string().optional().describe('Owning team ID'),
    },
    async ({ name, description, pointOfContact, teamId }) => {
      try {
        const input: Parameters<typeof client.createBusinessService>[0] = {
          name,
          description,
          point_of_contact: pointOfContact,
        };
        if (teamId) {
          input.team = { id: teamId, type: 'team_reference' };
        }
        const businessService = await client.createBusinessService(input);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Business service created', businessService }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'pagerduty_delete_business_service',
    `Delete a business service.

Args:
  - businessServiceId: Business service ID to delete

Returns:
  Confirmation of deletion.`,
    {
      businessServiceId: z.string().describe('Business service ID to delete'),
    },
    async ({ businessServiceId }) => {
      try {
        await client.deleteBusinessService(businessServiceId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `Business service ${businessServiceId} deleted` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Analytics
  // ===========================================================================
  server.tool(
    'pagerduty_get_incident_analytics',
    `Get raw incident analytics data.

Args:
  - since: Start of time range (ISO 8601, required)
  - until: End of time range (ISO 8601, required)
  - serviceIds: Filter by service IDs
  - teamIds: Filter by team IDs
  - urgency: Filter by urgency (high, low)
  - format: Response format

Returns:
  List of analytics data for incidents.`,
    {
      since: z.string().describe('Start of time range (ISO 8601)'),
      until: z.string().describe('End of time range (ISO 8601)'),
      serviceIds: z.array(z.string()).optional().describe('Filter by service IDs'),
      teamIds: z.array(z.string()).optional().describe('Filter by team IDs'),
      urgency: z.enum(['high', 'low']).optional().describe('Filter by urgency'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ since, until, serviceIds, teamIds, urgency, format }) => {
      try {
        const data = await client.getIncidentAnalytics(since, until, {
          serviceIds,
          teamIds,
          urgency,
        });
        return formatResponse(
          { items: data, count: data.length, hasMore: false },
          format,
          'analytics'
        );
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
