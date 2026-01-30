/**
 * Team Tools
 *
 * MCP tools for team management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { PagerDutyClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all team-related tools
 */
export function registerTeamTools(server: McpServer, client: PagerDutyClient): void {
  // ===========================================================================
  // List Teams
  // ===========================================================================
  server.tool(
    'pagerduty_list_teams',
    `List teams from PagerDuty.

Args:
  - query: Search query string
  - limit: Number of teams to return (1-100)
  - offset: Pagination offset
  - format: Response format

Returns:
  Paginated list of teams.`,
    {
      query: z.string().optional().describe('Search query'),
      limit: z.number().int().min(1).max(100).default(25),
      offset: z.number().int().min(0).default(0),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ query, limit, offset, format }) => {
      try {
        const result = await client.listTeams({ query, limit, offset });
        return formatResponse(result, format, 'teams');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Team
  // ===========================================================================
  server.tool(
    'pagerduty_get_team',
    `Get a single team by ID.

Args:
  - teamId: The team ID
  - format: Response format

Returns:
  The team record.`,
    {
      teamId: z.string().describe('Team ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ teamId, format }) => {
      try {
        const team = await client.getTeam(teamId);
        return formatResponse(team, format, 'team');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Create Team
  // ===========================================================================
  server.tool(
    'pagerduty_create_team',
    `Create a new team.

Args:
  - name: Team name (required)
  - description: Team description
  - parentId: Parent team ID

Returns:
  The created team.`,
    {
      name: z.string().describe('Team name'),
      description: z.string().optional().describe('Team description'),
      parentId: z.string().optional().describe('Parent team ID'),
    },
    async ({ name, description, parentId }) => {
      try {
        const input: Parameters<typeof client.createTeam>[0] = { name, description };
        if (parentId) {
          input.parent = { id: parentId, type: 'team_reference' };
        }
        const team = await client.createTeam(input);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Team created', team }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Update Team
  // ===========================================================================
  server.tool(
    'pagerduty_update_team',
    `Update an existing team.

Args:
  - teamId: Team ID to update
  - name: New name
  - description: New description
  - parentId: New parent team ID (null to remove parent)

Returns:
  The updated team.`,
    {
      teamId: z.string().describe('Team ID to update'),
      name: z.string().optional().describe('New name'),
      description: z.string().optional().describe('New description'),
      parentId: z.string().nullable().optional().describe('New parent team ID'),
    },
    async ({ teamId, name, description, parentId }) => {
      try {
        const input: Parameters<typeof client.updateTeam>[1] = {};
        if (name) input.name = name;
        if (description !== undefined) input.description = description;
        if (parentId !== undefined) {
          input.parent = parentId ? { id: parentId, type: 'team_reference' } : null;
        }
        const team = await client.updateTeam(teamId, input);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Team updated', team }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Delete Team
  // ===========================================================================
  server.tool(
    'pagerduty_delete_team',
    `Delete a team.

Args:
  - teamId: Team ID to delete

Returns:
  Confirmation of deletion.`,
    {
      teamId: z.string().describe('Team ID to delete'),
    },
    async ({ teamId }) => {
      try {
        await client.deleteTeam(teamId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `Team ${teamId} deleted` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // List Team Members
  // ===========================================================================
  server.tool(
    'pagerduty_list_team_members',
    `List members of a team.

Args:
  - teamId: The team ID
  - format: Response format

Returns:
  List of team members.`,
    {
      teamId: z.string().describe('Team ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ teamId, format }) => {
      try {
        const members = await client.listTeamMembers(teamId);
        return formatResponse(
          { items: members, count: members.length, hasMore: false },
          format,
          'members'
        );
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Add Team Member
  // ===========================================================================
  server.tool(
    'pagerduty_add_team_member',
    `Add a user to a team.

Args:
  - teamId: The team ID
  - userId: The user ID to add
  - role: Role for the user (manager, observer, responder)

Returns:
  Confirmation of addition.`,
    {
      teamId: z.string().describe('Team ID'),
      userId: z.string().describe('User ID to add'),
      role: z.enum(['manager', 'observer', 'responder']).optional().describe('Role for the user'),
    },
    async ({ teamId, userId, role }) => {
      try {
        await client.addTeamMember(teamId, userId, role);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `User ${userId} added to team ${teamId}` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Remove Team Member
  // ===========================================================================
  server.tool(
    'pagerduty_remove_team_member',
    `Remove a user from a team.

Args:
  - teamId: The team ID
  - userId: The user ID to remove

Returns:
  Confirmation of removal.`,
    {
      teamId: z.string().describe('Team ID'),
      userId: z.string().describe('User ID to remove'),
    },
    async ({ teamId, userId }) => {
      try {
        await client.removeTeamMember(teamId, userId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `User ${userId} removed from team ${teamId}` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
