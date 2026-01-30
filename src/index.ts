/**
 * PagerDuty MCP Server - Main Entry Point
 *
 * This file sets up the MCP server using Cloudflare's Agents SDK.
 * It supports both stateless (McpServer) and stateful (McpAgent) modes.
 *
 * MULTI-TENANT ARCHITECTURE:
 * Tenant credentials (API keys, etc.) are parsed from request headers,
 * allowing a single server deployment to serve multiple customers.
 *
 * Required Headers:
 * - X-PagerDuty-API-Key: API key for PagerDuty authentication
 *
 * Optional Headers:
 * - X-PagerDuty-From: Email address for From header (required for some operations)
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { McpAgent } from 'agents/mcp';
import { createPagerDutyClient } from './client.js';
import {
  registerEscalationPolicyTools,
  registerIncidentTools,
  registerOnCallTools,
  registerOtherTools,
  registerScheduleTools,
  registerServiceTools,
  registerTeamTools,
  registerUserTools,
} from './tools/index.js';
import {
  type Env,
  type TenantCredentials,
  parseTenantCredentials,
  validateCredentials,
} from './types/env.js';

// =============================================================================
// MCP Server Configuration
// =============================================================================

const SERVER_NAME = 'primrose-mcp-pagerduty';
const SERVER_VERSION = '1.0.0';

// =============================================================================
// MCP Agent (Stateful - uses Durable Objects)
// =============================================================================

/**
 * McpAgent provides stateful MCP sessions backed by Durable Objects.
 *
 * NOTE: For multi-tenant deployments, use the stateless mode (Option 2) instead.
 * The stateful McpAgent is better suited for single-tenant deployments where
 * credentials can be stored as wrangler secrets.
 */
export class PagerDutyMcpAgent extends McpAgent<Env> {
  server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });

  async init() {
    throw new Error(
      'Stateful mode (McpAgent) is not supported for multi-tenant deployments. ' +
        'Use the stateless /mcp endpoint with X-PagerDuty-API-Key header instead.'
    );
  }
}

// =============================================================================
// Stateless MCP Server (Recommended - no Durable Objects needed)
// =============================================================================

/**
 * Creates a stateless MCP server instance with tenant-specific credentials.
 *
 * MULTI-TENANT: Each request provides credentials via headers, allowing
 * a single server deployment to serve multiple tenants.
 */
function createStatelessServer(credentials: TenantCredentials): McpServer {
  const server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });

  const client = createPagerDutyClient(credentials);

  // Register all tool categories
  registerIncidentTools(server, client);
  registerServiceTools(server, client);
  registerUserTools(server, client);
  registerEscalationPolicyTools(server, client);
  registerScheduleTools(server, client);
  registerOnCallTools(server, client);
  registerTeamTools(server, client);
  registerOtherTools(server, client);

  // Test connection tool
  server.tool(
    'pagerduty_test_connection',
    'Test the connection to the PagerDuty API',
    {},
    async () => {
      try {
        const result = await client.testConnection();
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `Connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
            },
          ],
          isError: true,
        };
      }
    }
  );

  return server;
}

// =============================================================================
// Worker Export
// =============================================================================

export default {
  /**
   * Main fetch handler for the Worker
   */
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Health check endpoint
    if (url.pathname === '/health') {
      return new Response(JSON.stringify({ status: 'ok', server: SERVER_NAME }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // ==========================================================================
    // Stateless MCP with Streamable HTTP (Recommended for multi-tenant)
    // ==========================================================================
    if (url.pathname === '/mcp' && request.method === 'POST') {
      const credentials = parseTenantCredentials(request);

      try {
        validateCredentials(credentials);
      } catch (error) {
        return new Response(
          JSON.stringify({
            error: 'Unauthorized',
            message: error instanceof Error ? error.message : 'Invalid credentials',
            required_headers: ['X-PagerDuty-API-Key'],
            optional_headers: ['X-PagerDuty-From (required for some write operations)'],
          }),
          {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }

      const server = createStatelessServer(credentials);

      const { createMcpHandler } = await import('agents/mcp');
      const handler = createMcpHandler(server);
      return handler(request, env, ctx);
    }

    // SSE endpoint for legacy clients
    if (url.pathname === '/sse') {
      return new Response('SSE endpoint requires Durable Objects. Enable in wrangler.jsonc.', {
        status: 501,
      });
    }

    // Default response
    return new Response(
      JSON.stringify({
        name: SERVER_NAME,
        version: SERVER_VERSION,
        description: 'Multi-tenant PagerDuty MCP Server',
        endpoints: {
          mcp: '/mcp (POST) - Streamable HTTP MCP endpoint',
          health: '/health - Health check',
        },
        authentication: {
          description: 'Pass tenant credentials via request headers',
          required_headers: {
            'X-PagerDuty-API-Key': 'API key for PagerDuty authentication',
          },
          optional_headers: {
            'X-PagerDuty-From':
              'Email address for From header (required for incident create/update, notes, etc.)',
          },
        },
        available_tools: {
          incidents: [
            'pagerduty_list_incidents',
            'pagerduty_get_incident',
            'pagerduty_create_incident',
            'pagerduty_acknowledge_incident',
            'pagerduty_resolve_incident',
            'pagerduty_snooze_incident',
            'pagerduty_merge_incidents',
            'pagerduty_update_incident',
            'pagerduty_list_incident_alerts',
            'pagerduty_list_incident_log_entries',
            'pagerduty_list_incident_notes',
            'pagerduty_add_incident_note',
          ],
          services: [
            'pagerduty_list_services',
            'pagerduty_get_service',
            'pagerduty_create_service',
            'pagerduty_update_service',
            'pagerduty_delete_service',
          ],
          users: [
            'pagerduty_list_users',
            'pagerduty_get_user',
            'pagerduty_get_current_user',
            'pagerduty_create_user',
            'pagerduty_update_user',
            'pagerduty_delete_user',
          ],
          escalation_policies: [
            'pagerduty_list_escalation_policies',
            'pagerduty_get_escalation_policy',
            'pagerduty_create_escalation_policy',
            'pagerduty_update_escalation_policy',
            'pagerduty_delete_escalation_policy',
          ],
          schedules: [
            'pagerduty_list_schedules',
            'pagerduty_get_schedule',
            'pagerduty_create_schedule',
            'pagerduty_delete_schedule',
            'pagerduty_list_schedule_overrides',
            'pagerduty_create_schedule_override',
            'pagerduty_delete_schedule_override',
          ],
          oncalls: ['pagerduty_list_oncalls'],
          teams: [
            'pagerduty_list_teams',
            'pagerduty_get_team',
            'pagerduty_create_team',
            'pagerduty_update_team',
            'pagerduty_delete_team',
            'pagerduty_list_team_members',
            'pagerduty_add_team_member',
            'pagerduty_remove_team_member',
          ],
          other: [
            'pagerduty_list_abilities',
            'pagerduty_test_ability',
            'pagerduty_list_priorities',
            'pagerduty_list_vendors',
            'pagerduty_get_vendor',
            'pagerduty_list_log_entries',
            'pagerduty_get_log_entry',
            'pagerduty_list_addons',
            'pagerduty_list_maintenance_windows',
            'pagerduty_get_maintenance_window',
            'pagerduty_create_maintenance_window',
            'pagerduty_delete_maintenance_window',
            'pagerduty_list_extensions',
            'pagerduty_get_extension',
            'pagerduty_list_response_plays',
            'pagerduty_run_response_play',
            'pagerduty_list_tags',
            'pagerduty_create_tag',
            'pagerduty_delete_tag',
            'pagerduty_list_business_services',
            'pagerduty_get_business_service',
            'pagerduty_create_business_service',
            'pagerduty_delete_business_service',
            'pagerduty_get_incident_analytics',
          ],
          connection: ['pagerduty_test_connection'],
        },
      }),
      {
        headers: { 'Content-Type': 'application/json' },
      }
    );
  },
};
