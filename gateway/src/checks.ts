// Hook points for the defense layers. In week 1 everything is allowed.
// Week 3-4: policy engine plugs into beforeCall.
// Week 5: tool scanner plugs into onToolList.
// Week 6-7: injection detector plugs into afterCall.

export type Decision =
  | { action: "allow" }
  | { action: "block"; reason: string }
  | { action: "sanitize"; reason: string; replacement: unknown };

export type CallInfo = { tool: string; args: Record<string, unknown> | undefined };

export function beforeCall(_call: CallInfo): Decision {
  return { action: "allow" };
}

export function afterCall(_call: CallInfo, _result: unknown): Decision {
  return { action: "allow" };
}
