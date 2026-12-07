# Expense tracker MCP server

A stdio [MCP](https://modelcontextprotocol.io) server that lets Claude Desktop read and change your expense tracker data through the backend REST API.

The backend must be running: the desktop app, `npm run dev`, or the background service.

## Tools

| Area | Tools |
|---|---|
| Reports | `get_summary`, `get_expenses_by_category`, `get_monthly_trend`, `get_top_expenses` |
| Expenses | `list_expenses`, `add_expense`, `update_expense`, `delete_expense` |
| Income | `list_income`, `add_income`, `delete_income` |
| Categories | `list_categories`, `add_category` |
| Debts | `list_debts`, `add_debt`, `set_installment_paid` |

## Dates

All dates are Bogotá calendar days (`YYYY-MM-DD`), handled by the same helper the backend uses.

## Configuration

By default it reads `PORT`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `apps/backend/.env`, so no credentials need to live in the Claude Desktop config. To override them, see `.env.example`.

## Connect to Claude Desktop

Node 22.18+ runs `src/index.ts` directly; there's no build step. Add this to `~/Library/Application Support/Claude/claude_desktop_config.json`, then fully quit and reopen Claude Desktop:

```json
{
  "mcpServers": {
    "expense-tracker": {
      "command": "/opt/homebrew/bin/node",
      "args": [
        "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON",
        "/absolute/path/to/repo/apps/mcp/src/index.ts"
      ]
    }
  }
}
```

The flag silences a harmless warning about the shared date helper it imports from `apps/backend/src/common/dates.ts`. Use an absolute path to `node`, because Claude Desktop doesn't load your shell's `PATH`.

## Debug

```bash
npm run inspect --workspace=apps/mcp   # opens the MCP Inspector
```

The server logs to stderr only; stdout carries the MCP protocol.
