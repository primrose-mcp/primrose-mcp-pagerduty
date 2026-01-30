# PagerDuty MCP Server

[![Primrose MCP](https://img.shields.io/badge/Primrose-MCP-blue)](https://primrose.dev/mcp/pagerduty)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A Model Context Protocol (MCP) server for the PagerDuty API. This server enables AI assistants to interact with PagerDuty for incident management, on-call scheduling, and service monitoring.

## Features

- **Incidents** - Create, manage, and resolve incidents
- **Services** - Manage services and integrations
- **Users** - Manage users and contact methods
- **Escalation Policies** - Configure escalation paths
- **Schedules** - Manage on-call schedules
- **On-Calls** - Query current on-call information
- **Teams** - Manage teams and memberships
- **Other** - Additional utilities and resources

## Quick Start

The easiest way to get started is using the [Primrose SDK](https://github.com/primrose-ai/primrose-mcp):

```bash
npm install primrose-mcp
```

```typescript
import { createMCPClient } from 'primrose-mcp';

const client = createMCPClient('pagerduty', {
  headers: {
    'X-PagerDuty-API-Key': 'your-api-key'
  }
});
```

## Manual Installation

Clone and install dependencies:

```bash
git clone https://github.com/primrose-ai/primrose-mcp-pagerduty.git
cd primrose-mcp-pagerduty
npm install
```

## Configuration

### Required Headers

| Header | Description |
|--------|-------------|
| `X-PagerDuty-API-Key` | Your PagerDuty API key |

### Optional Headers

| Header | Description |
|--------|-------------|
| `X-PagerDuty-From` | Email address for From header (required for some operations) |

### Getting Your API Key

1. Log into [PagerDuty](https://app.pagerduty.com)
2. Navigate to Configuration > API Access Keys
3. Click "Create New API Key"
4. Choose "Read/Write API Key" for full access

## Available Tools

### Incident Tools
- `pagerduty_list_incidents` - List incidents with filters
- `pagerduty_get_incident` - Get incident details
- `pagerduty_create_incident` - Create a new incident
- `pagerduty_update_incident` - Update incident status/details
- `pagerduty_acknowledge_incident` - Acknowledge an incident
- `pagerduty_resolve_incident` - Resolve an incident
- `pagerduty_reassign_incident` - Reassign to another user
- `pagerduty_add_incident_note` - Add a note to an incident
- `pagerduty_merge_incidents` - Merge multiple incidents

### Service Tools
- `pagerduty_list_services` - List all services
- `pagerduty_get_service` - Get service details
- `pagerduty_create_service` - Create a new service
- `pagerduty_update_service` - Update service settings
- `pagerduty_delete_service` - Delete a service

### User Tools
- `pagerduty_list_users` - List all users
- `pagerduty_get_user` - Get user details
- `pagerduty_create_user` - Create a new user
- `pagerduty_update_user` - Update user profile
- `pagerduty_delete_user` - Delete a user

### Escalation Policy Tools
- `pagerduty_list_escalation_policies` - List all policies
- `pagerduty_get_escalation_policy` - Get policy details
- `pagerduty_create_escalation_policy` - Create a policy
- `pagerduty_update_escalation_policy` - Update a policy
- `pagerduty_delete_escalation_policy` - Delete a policy

### Schedule Tools
- `pagerduty_list_schedules` - List all schedules
- `pagerduty_get_schedule` - Get schedule details
- `pagerduty_create_schedule` - Create a schedule
- `pagerduty_update_schedule` - Update a schedule
- `pagerduty_delete_schedule` - Delete a schedule
- `pagerduty_create_schedule_override` - Create an override

### On-Call Tools
- `pagerduty_list_oncalls` - List current on-calls
- `pagerduty_get_oncall_for_schedule` - Get on-call for a schedule

### Team Tools
- `pagerduty_list_teams` - List all teams
- `pagerduty_get_team` - Get team details
- `pagerduty_create_team` - Create a new team
- `pagerduty_update_team` - Update team settings
- `pagerduty_delete_team` - Delete a team
- `pagerduty_add_team_member` - Add member to team
- `pagerduty_remove_team_member` - Remove member from team

## Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Build for production
npm run build

# Run tests
npm test

# Type check
npm run typecheck

# Lint
npm run lint
```

## Related Resources

- [Primrose SDK](https://github.com/primrose-ai/primrose-mcp) - Unified SDK for all Primrose MCP servers
- [PagerDuty API Documentation](https://developer.pagerduty.com/api-reference/)
- [PagerDuty Developer Portal](https://developer.pagerduty.com/)
- [Model Context Protocol](https://modelcontextprotocol.io/)
