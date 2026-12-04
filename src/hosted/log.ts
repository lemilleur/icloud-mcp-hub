const SENSITIVE_FIELD = /password|token|authorization|secret|key/iu;
const AUTH_VALUE = /\b(?:bearer|basic)\s+\S+/giu;
const SECRET_ASSIGNMENT = /\b(?:app[-_]?password|password|token|secret|authorization|icloud_mcp_encryption_key)\s*[:=]\s*(?:"[^"]*"|'[^']*'|[^\s,;]+)/giu;

export interface LogFields {
  [key: string]: unknown;
}

export function structuredLog(message: string, fields: LogFields = {}): void {
  const record: LogFields = { msg: message, ts: new Date().toISOString(), ...fields };
  console.error(JSON.stringify(record, redactReplacer));
}

function redactReplacer(_key: string, value: unknown): unknown {
  if (SENSITIVE_FIELD.test(_key)) {
    return "[redacted]";
  }
  if (typeof value === "string") {
    return value.replace(AUTH_VALUE, "[redacted]").replace(SECRET_ASSIGNMENT, "[redacted]");
  }
  return value;
}
