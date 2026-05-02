# Session Teleport

**The "Save Button" missing from Claude Code.**

Ever had a long Claude Code session where you figured out the architecture, fixed tricky bugs, made important decisions... then had to start a new session and explain everything from scratch? That's the problem.

Session Teleport is an MCP server that gives Claude a new tool: `create_session_snapshot`. Before ending a session, ask Claude to create a snapshot. It will analyze the entire conversation and generate a clean `.md` file with everything that matters — no context lost.

Next session, just drop that file in, and Claude picks up exactly where you left off.

## How it works

```
Session 1 (getting heavy)          Session 2 (fresh start)
┌─────────────────────────┐        ┌─────────────────────────┐
│ Long conversation...    │        │                         │
│ Architecture decisions  │        │ "Read snapshot file     │
│ Bugs fixed              │  ───>  │  and restore context"   │
│ User preferences        │        │                         │
│ TODOs remaining         │  .md   │ Claude has full context │
│                         │ file   │ Picks up where we       │
│ "Create a snapshot"     │        │ left off                │
└─────────────────────────┘        └─────────────────────────┘
```

1. You ask Claude: *"Create a session snapshot"*
2. Claude analyzes the full conversation
3. Extracts: technical context, decisions made, user preferences, remaining TODOs
4. Writes a `snapshot_YYYY-MM-DD_project-name.md` file
5. The file starts with a **Restore Instruction** that tells the next Claude instance to adopt all the context automatically

## Installation

```bash
git clone https://github.com/YOUR_USERNAME/session-teleport.git
cd session-teleport
npm install
npm run build
```

## Configuration

Add to your `~/.mcp.json` file (create it if it doesn't exist):

```json
{
  "mcpServers": {
    "session-teleport": {
      "command": "node",
      "args": ["/absolute/path/to/session-teleport/dist/server.js"]
    }
  }
}
```

Then restart Claude Code.

## Usage

Once configured, just ask Claude in natural language:

> "Create a session snapshot for this project"

> "Snapshot this session before I close it"

> "Save everything we discussed into a snapshot"

Claude will automatically fill in all the details from the conversation.

### Parameters

| Parameter | Required | Description |
|-----------|----------|-------------|
| `project_name` | Yes | Project name (used in filename and title) |
| `tech_context` | Yes | Languages, frameworks, current codebase state |
| `decisions` | Yes | Architecture & design decisions with rationale |
| `memory_state` | Yes | User preferences, constraints, working style |
| `todos` | Yes | Remaining tasks, next steps, open questions |
| `compress` | No | `true` for a compact format that uses fewer tokens |
| `output_dir` | No | Where to save the file (defaults to current directory) |

### Compressed mode

Pass `compress: true` to get a compact version. Each section becomes a single line instead of full paragraphs. Use this when your next session's context window is tight and you want to save tokens.

**Normal:**
```markdown
## CONTEXTE TECHNIQUE
- TypeScript + Node.js
- Using Express for the API
- PostgreSQL database with Prisma ORM
```

**Compressed:**
```markdown
**Tech:** TypeScript + Node.js | Using Express for the API | PostgreSQL database with Prisma ORM
```

## Restoring a session

In your new Claude Code session:

```
Read the file snapshot_2026-05-02_my-project.md and restore the session context.
```

That's it. Claude reads the restore instruction at the top of the file and resumes with full context.

## Why this exists

Claude Code sessions have a context window. The longer you work, the more tokens you consume. At some point you need to start fresh — but starting fresh means losing everything Claude learned during the session.

This tool bridges that gap. Think of it as a save file for your AI pair programming sessions.

## License

MIT
