import { appendFileSync, mkdirSync } from "node:fs";

mkdirSync("logs", { recursive: true });
const FILE = "logs/calls.jsonl";

// IMPORTANT: with stdio transport, stdout is the MCP channel.
// All human-readable logs must go to stderr, never stdout.
export function logEvent(event: Record<string, unknown>) {
  const line = JSON.stringify({ ts: new Date().toISOString(), ...event });
  appendFileSync(FILE, line + "\n");
  process.stderr.write(`[agentshield] ${line}\n`);
}
