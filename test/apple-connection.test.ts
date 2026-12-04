import { describe, expect, it, vi } from "vitest";
import {
  checkMailEndpoints,
  connectionErrorCode,
} from "../src/portal/apple.js";
import { buildConfig, mailAccountFromConfig } from "../src/config.js";
import { SmtpMailer, createSmtpSender } from "../src/smtp.js";
import nodemailer from "nodemailer";

describe("iCloud mailbox verification", () => {
  it("uses a separate mailbox address for IMAP and message sender while retaining the Apple login", async () => {
    const config = buildConfig({
      email: "apple-login@live.ru",
      mailEmail: "mailbox@icloud.com",
      appPassword: "abcd-efgh-ijkl-mnop",
    });
    expect(config.email).toBe("apple-login@live.ru");
    expect(mailAccountFromConfig(config).email).toBe("mailbox@icloud.com");
    const send = vi.fn(async () => ({ messageId: "test-only" }));
    await new SmtpMailer(config, { send }).send({
      to: "fixture@example.invalid",
      subject: "Fixture",
      text: "Fixture",
    });
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ from: "mailbox@icloud.com" }),
    );
  });

  it("does not attempt SMTP when IMAP rejects authentication and returns no raw error", async () => {
    const smtp = vi.fn(async () => {});
    const status = await checkMailEndpoints(async () => {
      throw new Error("AUTHENTICATIONFAILED secret-user secret-password");
    }, smtp);
    expect(status).toMatchObject({ state: "error", code: "AUTH_FAILED" });
    expect(JSON.stringify(status)).not.toContain("secret");
    expect(smtp).not.toHaveBeenCalled();
  });

  it("authenticates SMTP with the mailbox address instead of the external Apple login", async () => {
    const transport = {
      sendMail: vi.fn(async () => ({ messageId: "fixture" })),
    };
    const createTransport = vi
      .spyOn(nodemailer, "createTransport")
      .mockReturnValue(
        transport as unknown as ReturnType<typeof nodemailer.createTransport>,
      );
    try {
      const config = buildConfig({
        email: "apple-login@live.ru",
        mailEmail: "mailbox@icloud.com",
        appPassword: "test-app-password",
      });
      await createSmtpSender(config).send({ to: "fixture@example.invalid" });
      expect(createTransport).toHaveBeenCalledWith(
        expect.objectContaining({
          auth: { user: "mailbox@icloud.com", pass: "test-app-password" },
        }),
      );
    } finally {
      createTransport.mockRestore();
    }
  });

  it("keeps IMAP available when SMTP fails and distinguishes the sending check", async () => {
    const status = await checkMailEndpoints(
      async () => [],
      async () => {
        throw Object.assign(new Error("private server response"), {
          code: "EAUTH",
        });
      },
    );
    expect(status).toMatchObject({
      state: "connected",
      smtpState: "error",
      smtpCode: "AUTH_FAILED",
    });
    expect(JSON.stringify(status)).not.toContain("private");
    expect(connectionErrorCode(new Error("Connection timed out"))).toBe(
      "NETWORK_ERROR",
    );
  });

  it("marks both mail capabilities verified only after their respective checks", async () => {
    expect(
      await checkMailEndpoints(
        async () => [],
        async () => {},
      ),
    ).toMatchObject({ state: "connected", smtpState: "connected" });
  });
});
