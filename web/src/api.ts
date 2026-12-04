export type Service = "calendar" | "contacts" | "mail";
export type PermissionKey =
  | "allowCalendarWrite"
  | "allowContactsWrite"
  | "allowMailWrite"
  | "allowSend"
  | "allowCalendarDelete"
  | "allowContactsDelete"
  | "allowMailDelete";
export type Permissions = Record<PermissionKey, boolean>;
export const emptyPermissions: Permissions = {
  allowCalendarWrite: false,
  allowContactsWrite: false,
  allowMailWrite: false,
  allowSend: false,
  allowCalendarDelete: false,
  allowContactsDelete: false,
  allowMailDelete: false,
};
export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}
export interface Connection {
  id: string;
  email: string;
  mailEmail: string;
  services: Service[];
  permissions: Permissions;
  timezone: string;
  statuses: Partial<
    Record<
      Service,
      {
        state: "connected" | "error";
        checkedAt: string;
        code?: string;
        smtpState?: "connected" | "error";
        smtpCode?: string;
      }
    >
  >;
  createdAt: string;
  updatedAt: string;
}
export interface TokenInfo {
  id: string;
  prefix: string;
  createdAt: string;
  lastUsedAt: string | null;
}
export interface Dashboard {
  user: User;
  csrf: string;
  mcpUrl: string;
  connection: Connection | null;
  token: TokenInfo | null;
  events: { action: string; date: string }[];
}
export class ApiFailure extends Error {
  constructor(
    public code: string,
    public status: number,
    public details?: { statuses?: Connection["statuses"] },
  ) {
    super(code);
  }
}
export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
  csrf?: string,
): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    credentials: "same-origin",
    headers: {
      ...(body === undefined ? {} : { "content-type": "application/json" }),
      ...(csrf ? { "x-csrf-token": csrf } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const result = await response.json();
  if (!response.ok)
    throw new ApiFailure(
      result.error?.code ?? "INTERNAL_ERROR",
      response.status,
      result.error?.details,
    );
  return result as T;
}
