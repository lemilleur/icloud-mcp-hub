import { buildConfig } from "../config.js";
import { createApp } from "../server.js";
import { createDavFetch } from "../dav/http.js";
import nodemailer from "nodemailer";
import type { ConnectionChecker, ConnectionStatuses } from "./model.js";

export const checkAppleConnection: ConnectionChecker = async (input) => {
  const config = buildConfig({
    email: input.email,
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
        try {
          if (service === "calendar") await app.calendar!.listCalendars();
          if (service === "contacts") await app.contacts!.listAddressBooks();
          if (service === "mail") {
            await app.mail!.listMailboxes();
            const transport = nodemailer.createTransport({
              host: "smtp.mail.me.com",
              port: 587,
              secure: false,
              requireTLS: true,
              auth: { user: input.email, pass: input.password },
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
          statuses[service] = {
            state: "connected",
            checkedAt: new Date().toISOString(),
          };
        } catch {
          statuses[service] = {
            state: "error",
            checkedAt: new Date().toISOString(),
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
