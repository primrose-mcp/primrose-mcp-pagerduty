/**
 * User Tools
 *
 * MCP tools for user management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { PagerDutyClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all user-related tools
 */
export function registerUserTools(server: McpServer, client: PagerDutyClient): void {
  // ===========================================================================
  // List Users
  // ===========================================================================
  server.tool(
    'pagerduty_list_users',
    `List users from PagerDuty with optional filtering.

Args:
  - teamIds: Filter by team IDs
  - query: Search query string
  - include: Additional data to include (contact_methods, notification_rules, teams)
  - limit: Number of users to return (1-100)
  - offset: Pagination offset
  - format: Response format

Returns:
  Paginated list of users.`,
    {
      teamIds: z.array(z.string()).optional().describe('Filter by team IDs'),
      query: z.string().optional().describe('Search query'),
      include: z
        .array(z.enum(['contact_methods', 'notification_rules', 'teams']))
        .optional()
        .describe('Additional data to include'),
      limit: z.number().int().min(1).max(100).default(25),
      offset: z.number().int().min(0).default(0),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ teamIds, query, include, limit, offset, format }) => {
      try {
        const result = await client.listUsers({ teamIds, query, include, limit, offset });
        return formatResponse(result, format, 'users');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get User
  // ===========================================================================
  server.tool(
    'pagerduty_get_user',
    `Get a single user by ID.

Args:
  - userId: The user ID
  - include: Additional data to include
  - format: Response format

Returns:
  The user record with all available fields.`,
    {
      userId: z.string().describe('User ID'),
      include: z
        .array(z.enum(['contact_methods', 'notification_rules', 'teams']))
        .optional()
        .describe('Additional data to include'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ userId, include, format }) => {
      try {
        const user = await client.getUser(userId, include);
        return formatResponse(user, format, 'user');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Current User
  // ===========================================================================
  server.tool(
    'pagerduty_get_current_user',
    `Get the currently authenticated user.

Args:
  - format: Response format

Returns:
  The current user's record.`,
    {
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ format }) => {
      try {
        const user = await client.getCurrentUser();
        return formatResponse(user, format, 'user');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Create User
  // ===========================================================================
  server.tool(
    'pagerduty_create_user',
    `Create a new user in PagerDuty.

Requires X-PagerDuty-From header with a valid email address.

Args:
  - name: User name (required)
  - email: User email (required)
  - role: User role
  - timeZone: User time zone
  - jobTitle: Job title
  - description: User description

Returns:
  The created user.`,
    {
      name: z.string().describe('User name'),
      email: z.string().email().describe('User email'),
      role: z.string().optional().describe('User role'),
      timeZone: z.string().optional().describe('User time zone'),
      jobTitle: z.string().optional().describe('Job title'),
      description: z.string().optional().describe('User description'),
    },
    async ({ name, email, role, timeZone, jobTitle, description }) => {
      try {
        const user = await client.createUser({
          name,
          email,
          role,
          time_zone: timeZone,
          job_title: jobTitle,
          description,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'User created', user }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Update User
  // ===========================================================================
  server.tool(
    'pagerduty_update_user',
    `Update an existing user.

Args:
  - userId: User ID to update
  - name: New name
  - email: New email
  - role: New role
  - timeZone: New time zone
  - jobTitle: New job title
  - description: New description

Returns:
  The updated user.`,
    {
      userId: z.string().describe('User ID to update'),
      name: z.string().optional().describe('New name'),
      email: z.string().email().optional().describe('New email'),
      role: z.string().optional().describe('New role'),
      timeZone: z.string().optional().describe('New time zone'),
      jobTitle: z.string().optional().describe('New job title'),
      description: z.string().optional().describe('New description'),
    },
    async ({ userId, name, email, role, timeZone, jobTitle, description }) => {
      try {
        const input: Parameters<typeof client.updateUser>[1] = {};
        if (name) input.name = name;
        if (email) input.email = email;
        if (role) input.role = role;
        if (timeZone) input.time_zone = timeZone;
        if (jobTitle) input.job_title = jobTitle;
        if (description !== undefined) input.description = description;

        const user = await client.updateUser(userId, input);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'User updated', user }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Delete User
  // ===========================================================================
  server.tool(
    'pagerduty_delete_user',
    `Delete a user.

Args:
  - userId: User ID to delete

Returns:
  Confirmation of deletion.`,
    {
      userId: z.string().describe('User ID to delete'),
    },
    async ({ userId }) => {
      try {
        await client.deleteUser(userId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `User ${userId} deleted` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
