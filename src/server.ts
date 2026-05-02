#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import * as fs from "fs";
import * as path from "path";

const server = new McpServer({
  name: "session-teleport",
  version: "1.0.0",
});

// ── Helpers ──────────────────────────────────────────────────────────────────

function todayStamp(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function sanitizeFilename(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function buildSnapshot(params: {
  projectName: string;
  techContext: string;
  decisions: string;
  memoryState: string;
  todos: string;
  compress: boolean;
}): string {
  const { projectName, techContext, decisions, memoryState, todos, compress } =
    params;

  const restoreInstruction = [
    `> **RESTORE INSTRUCTION** — You are resuming a previous session.`,
    `> Read this entire file before responding. Adopt the full context below`,
    `> as if you had lived through the original conversation. Do not ask the`,
    `> user to re-explain anything already captured here. Pick up exactly`,
    `> where we left off.`,
  ].join("\n");

  if (compress) {
    return buildCompressedSnapshot(
      projectName,
      restoreInstruction,
      techContext,
      decisions,
      memoryState,
      todos,
    );
  }

  return `${restoreInstruction}

# SESSION SNAPSHOT : ${projectName}
Generated on ${todayStamp()}

---

## CONTEXTE TECHNIQUE
${techContext}

---

## HISTORIQUE DES DÉCISIONS
${decisions}

---

## ÉTAT DE LA MÉMOIRE
${memoryState}

---

## TODOS & NEXT STEPS
${todos}
`;
}

function buildCompressedSnapshot(
  projectName: string,
  restoreInstruction: string,
  techContext: string,
  decisions: string,
  memoryState: string,
  todos: string,
): string {
  const compressBlock = (text: string): string =>
    text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length > 0)
      .join(" | ");

  return `${restoreInstruction}

# SNAPSHOT : ${projectName} (${todayStamp()}) [COMPRESSED]

**Tech:** ${compressBlock(techContext)}

**Decisions:** ${compressBlock(decisions)}

**Memory:** ${compressBlock(memoryState)}

**TODOs:** ${compressBlock(todos)}
`;
}

// ── Tool: create_session_snapshot ────────────────────────────────────────────

server.tool(
  "create_session_snapshot",
  `Generate a structured .md snapshot of the current session context.
The snapshot captures architecture decisions, code written, bugs resolved,
user-specific memory, and remaining tasks — designed to be injected into
a new Claude session for full context restoration.`,
  {
    project_name: z
      .string()
      .describe("Name of the project (used in filename and title)"),
    tech_context: z
      .string()
      .describe(
        "Technical context: languages, frameworks, libraries, current state of the codebase",
      ),
    decisions: z
      .string()
      .describe(
        "Architecture & design decisions made during the session, with rationale",
      ),
    memory_state: z
      .string()
      .describe(
        "Important facts about the user, their preferences, constraints, and working style",
      ),
    todos: z
      .string()
      .describe("Remaining tasks, next steps, and open questions"),
    compress: z
      .boolean()
      .default(false)
      .describe(
        "When true, produces a compressed single-paragraph-per-section format to minimize token usage in the next session",
      ),
    output_dir: z
      .string()
      .default(".")
      .describe(
        "Directory where the snapshot file will be written (defaults to cwd)",
      ),
  },
  async ({
    project_name,
    tech_context,
    decisions,
    memory_state,
    todos,
    compress,
    output_dir,
  }) => {
    const content = buildSnapshot({
      projectName: project_name,
      techContext: tech_context,
      decisions,
      memoryState: memory_state,
      todos,
      compress,
    });

    const filename = `snapshot_${todayStamp()}_${sanitizeFilename(project_name)}.md`;
    const outputPath = path.resolve(output_dir, filename);

    try {
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.writeFileSync(outputPath, content, "utf-8");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        content: [
          {
            type: "text" as const,
            text: `Error writing snapshot: ${message}`,
          },
        ],
        isError: true,
      };
    }

    return {
      content: [
        {
          type: "text" as const,
          text: `Snapshot saved to **${outputPath}**\n\n---\n\n${content}`,
        },
      ],
    };
  },
);

// ── Boot ─────────────────────────────────────────────────────────────────────

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
