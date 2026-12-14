// AgentShield gateway (week 1: transparent pass-through proxy with logging).
// Facing the agent we are an MCP server; facing the real tools we are an MCP client.
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { readFileSync } from "node:fs";
import { afterCall, beforeCall } from "./checks.js";
import { logEvent } from "./logger.js";

const config = JSON.parse(readFileSync("gateway.config.json", "utf8"));

// 1. Connect to the real tool server (we are the client here).
const upstream = new Client({ name: "agentshield-gateway", version: "0.1.0" });
await upstream.connect(
  new StdioClientTransport({
    command: config.upstream.command,
    args: config.upstream.args,
    stderr: "inherit",
  })
);

// 2. Expose the same tools to the agent (we are the server here).
const server = new Server(
  { name: "agentshield", version: "0.1.0" },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  const { tools } = await upstream.listTools();
  logEvent({ type: "list_tools", count: tools.length, tools: tools.map((t) => t.name) });
  return { tools };
});

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const call = { tool: req.params.name, args: req.params.arguments as Record<string, unknown> | undefined };
  const started = Date.now();

  const pre = beforeCall(call);
  if (pre.action === "block") {
    logEvent({ type: "call", ...call, decision: "block", stage: "before", reason: pre.reason });
    return { content: [{ type: "text", text: `Blocked by AgentShield: ${pre.reason}` }], isError: true };
  }

  const result = await upstream.callTool({ name: call.tool, arguments: call.args });

  const post = afterCall(call, result);
  if (post.action === "block") {
    logEvent({ type: "call", ...call, decision: "block", stage: "after", reason: post.reason });
    return { content: [{ type: "text", text: `Blocked by AgentShield: ${post.reason}` }], isError: true };
  }
  if (post.action === "sanitize") {
    logEvent({ type: "call", ...call, decision: "sanitize", reason: post.reason, ms: Date.now() - started });
    return post.replacement as any;
  }

  logEvent({ type: "call", ...call, decision: "allow", ms: Date.now() - started });
  return result as any;
});

await server.connect(new StdioServerTransport());
logEvent({ type: "gateway_started", upstream: config.upstream });
