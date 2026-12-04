import { buildConfig, type IcloudConfig } from "../config.js";
import { createApp } from "../server.js";
import { createDavFetch } from "../dav/http.js";
import nodemailer from "nodemailer";
import type {
  ConnectionChecker,
  ConnectionStatuses,
  ServiceStatus,
} from "./model.js";

export function connectionErrorCode(
  error: unknown,
): NonNullable<ServiceStatus["code"]> {
  const code =
    typeof error === "object" && error
      ? String((error as { code?: unknown }).code ?? "")
      : "";
  const message = error instanceof Error ? error.message : "";
  if (
    code === "EAUTH" ||
    /authentication.?failed|invalid credentials|invalidlogin|login failed|\b(?:401|403)\b/iu.test(
      message,
    )
  )
    return "AUTH_FAILED";
  if (
    /ETIMEDOUT|ECONN|ESOCKET|ENOTFOUND|EAI_|CERT_|TLS/iu.test(code) ||
    /timed? out|timeout|connection|socket|network|certificate/iu.test(message)
  )
    return "NETWORK_ERROR";
  return "CONNECTION_ERROR";
}

// Receiving mail and sending mail are checked independently. An SMTP failure
// must not disable a working IMAP mailbox or grant permission to send.
export async function checkMailEndpoints(
  imap: () => Promise<unknown>,
  smtp: () => Promise<unknown>,
): Promise<ServiceStatus> {
  const checkedAt = new Date().toISOString();
  try {
    await imap();
  } catch (error) {
    return { state: "error", checkedAt, code: connectionErrorCode(error) };
  }
  try {
    await smtp();
    return { state: "connected", checkedAt, smtpState: "connected" };
  } catch (error) {
    return {
      state: "connected",
      checkedAt,
      smtpState: "error",
      smtpCode: connectionErrorCode(error),
    };
  }
}

async function verifySmtp(config: IcloudConfig): Promise<void> {
  const transport = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: false,
    requireTLS: true,
    auth: { user: config.mailEmail ?? config.email, pass: config.appPassword },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
    tls: { minVersion: "TLSv1.2" },
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  try {
    await transport.verify();
  } finally {
    transport.close();
  }
}

export const checkAppleConnection: ConnectionChecker = async (input) => {
  const config = buildConfig({
    email: input.email,
    mailEmail: input.mailEmail,
    appPassword: input.password,
    services: input.services,
    timezone: input.timezone,
    permissions: {
      readOnly: true,
      allowSend: false,
      allowMailWrite: false,
      allowCalendarWrite: false,
      allowContactsWrite: false,
      allowDelete: false,
      allowExpunge: false,
    },
    allowFileAttachments: false,
  });
  const davFetch = createDavFetch({
    username: input.email,
    password: input.password,
    timeoutMs: 10_000,
    userAgent: "icloud-mcp-hub",
  });
  const app = createApp({ config, davFetch });
  const statuses: ConnectionStatuses = {};
  try {
    await Promise.all(
      input.services.map(async (service) => {
        if (service === "mail") {
          statuses.mail = await checkMailEndpoints(
            () => app.mail!.listMailboxes(),
            () => verifySmtp(config),
          );
          return;
        }
        try {
          if (service === "calendar") await app.calendar!.listCalendars();
          if (service === "contacts") await app.contacts!.listAddressBooks();
          statuses[service] = {
            state: "connected",
            checkedAt: new Date().toISOString(),
          };
        } catch (error) {
          statuses[service] = {
            state: "error",
            checkedAt: new Date().toISOString(),
            code: connectionErrorCode(error),
          };
        }
      }),
    );
  } finally {
    await app.session?.close();
    await app.server.close();
  }
  return statuses;
};
