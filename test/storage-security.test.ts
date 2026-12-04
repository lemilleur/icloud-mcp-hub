import { mkdtemp, readFile, writeFile, mkdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FileUserStore } from "../src/hosted/file-store.js";
import { importEncryptionKey } from "../src/hosted/crypto.js";
import { addUser } from "../src/hosted/users.js";
import { buildVcard } from "../src/contacts/vcard.js";
import { ImapSession } from "../src/imap-session.js";
import { IcloudMailService } from "../src/mail-service.js";
import { MAX_MESSAGE_SOURCE_BYTES, defaultWritePermissions } from "../src/config.js";
import { readAppPassword } from "../src/hosted/cli.js";
import { Readable } from "node:stream";
import { MockImapConnection, sampleDataset, sessionForMock } from "./mock-imap.js";

const directories: string[] = [];
afterEach(async () => {
  for (const directory of directories.splice(0)) {
    const target = path.resolve(directory);
    if (path.dirname(target) !== path.resolve(os.tmpdir()) || !path.basename(target).startsWith("icloud-storage-security-")) {
      throw new Error("Refusing cleanup outside this test's temporary directories.");
    }
    await rm(target, { recursive: true, force: true });
  }
});
async function storePath() {
  const directory = await mkdtemp(path.join(os.tmpdir(), "icloud-storage-security-"));
  directories.push(directory);
  return path.join(directory, "users.json");
}

describe("user file store", () => {
  it("preserves independent users during parallel writes through separate store instances", async () => {
    const file = await storePath();
    const key = await importEncryptionKey("ab".repeat(32));
    await Promise.all(Array.from({ length: 12 }, (_, index) => addUser(new FileUserStore(file), key, {
      id: `user${index}`, email: `user${index}@icloud.com`, appPassword: "dummy-secret",
    })));
    const users = await new FileUserStore(file).list();
    expect(new Set(users.map((user) => user.id)).size).toBe(12);
    expect(await readFile(file, "utf8")).not.toContain("dummy-secret");
  });

  it("refuses to replace malformed store contents with an empty list", async () => {
    const file = await storePath();
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, '{"users": "broken"}');
    await expect(new FileUserStore(file).delete("any")).rejects.toThrow(/refusing to overwrite/);
    expect(await readFile(file, "utf8")).toBe('{"users": "broken"}');
  });
});

describe("private data bounds", () => {
  it("accepts a password through stdin and bounds empty or oversized input", async () => {
    expect(await readAppPassword(Readable.from(["abcd-efgh-", "ijkl-mnop\n"])) ).toBe("abcd-efgh-ijkl-mnop");
    await expect(readAppPassword(Readable.from(["\n"]))).rejects.toThrow(/empty/);
    await expect(readAppPassword(Readable.from(["x".repeat(1025)]))).rejects.toThrow(/too long/);
  });
  it("does not allow contact fields or members to inject new vCard records", () => {
    const { vcard } = buildVcard({
      fn: "name\r\nEND:VCARD\r\nBEGIN:VCARD", kind: "group", members: ["id\r\nEMAIL:injected@example.invalid"],
    });
    expect(vcard.split("\r\n").filter((line) => line === "BEGIN:VCARD")).toHaveLength(1);
    expect(vcard.split("\r\n").filter((line) => line === "END:VCARD")).toHaveLength(1);
    expect(vcard).not.toContain("\r\nEMAIL:injected");
  });

  it("requests a bounded source when reading an email", async () => {
    const { boxes, messages } = sampleDataset();
    const mock = new MockImapConnection(boxes, messages);
    const fetchOne = vi.spyOn(mock, "fetchOne");
    const session = sessionForMock(mock);
    try {
      await new IcloudMailService(session, defaultWritePermissions()).getMessage({ uid: 101 });
      expect(fetchOne).toHaveBeenCalledWith(101, expect.objectContaining({
        source: { start: 0, maxLength: MAX_MESSAGE_SOURCE_BYTES },
      }), { uid: true });
    } finally { await session.close(); }
  });

  it("keeps command diagnostics bounded and removes all command arguments", async () => {
    const mock = new MockImapConnection([], []);
    const session = new ImapSession({
      email: "dummy@icloud.com", appPassword: "dummy-password", host: "imap.mail.me.com", port: 993, secure: true,
    }, (options) => {
      options.onClientCommand?.('A1 LOGIN "dummy@icloud.com" "dummy-password"');
      for (let i = 0; i < 500; i++) options.onClientCommand?.(`A${i + 2} NOOP`);
      return mock;
    });
    try {
      await session.withConnection(async () => undefined);
      expect(session.recordedCommands).toHaveLength(200);
      expect(session.recordedCommands.join(" ")).not.toContain("dummy");
    } finally { await session.close(); }
  });
});
