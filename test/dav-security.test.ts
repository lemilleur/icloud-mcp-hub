import { describe, expect, it, vi } from "vitest";
import { assertDavResourceUrl, createDavFetch } from "../src/dav/http.js";
import { buildConfig } from "../src/config.js";
import { DavClient } from "../src/dav/client.js";
import { CalendarService } from "../src/calendar/service.js";
import { ContactsService } from "../src/contacts/service.js";

function fixture(fetchImpl: typeof fetch) {
  return createDavFetch({ username: "dummy@icloud.com", password: "dummy-app-password", timeoutMs: 1000, userAgent: "test", fetchImpl });
}

describe("DAV credential destination validation", () => {
  it.each([
    "https://attacker.invalid/item", "http://caldav.icloud.com/item", "https://127.0.0.1/item",
    "https://169.254.169.254/latest/meta-data/", "https://p1-caldav.icloud.com.attacker.invalid/item",
    "https://caldav.icloud.com:444/item", "https://user:password@caldav.icloud.com/item",
    "https://caldav.icloud.com/item?other=1", "https://caldav.icloud.com/item#fragment",
    "https://caldav.icloud.com/123/a%2fb", "https://caldav.icloud.com/123/%252e%252e/file",
  ])("refuses %s before sending credentials", async (url) => {
    const fetchImpl = vi.fn<typeof fetch>();
    await expect(fixture(fetchImpl)({ method: "GET", url })).rejects.toThrow(/DAV URL/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it.each(["https://attacker.invalid/steal", "http://p01-caldav.icloud.com/123/"])("does not follow unsafe redirect %s", async (location) => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 302, headers: { location } }));
    await expect(fixture(fetchImpl)({ method: "PROPFIND", url: "https://caldav.icloud.com/" })).rejects.toThrow(/trusted/);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("follows Apple shard discovery redirects with credentials", async () => {
    const fetchImpl = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 307, headers: { location: "https://p01-caldav.icloud.com/123/" } }))
      .mockResolvedValueOnce(new Response("<test/>", { status: 207 }));
    const result = await fixture(fetchImpl)({ method: "PROPFIND", url: "https://caldav.icloud.com/" });
    expect(result.url).toBe("https://p01-caldav.icloud.com/123/");
    expect(result.text).toBe("<test/>");
    const headers = fetchImpl.mock.calls[1]![1]!.headers as Headers;
    expect(headers.get("authorization")).toMatch(/^Basic /);
  });

  it("keeps the timeout active while reading the response body", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockImplementation(async (_url, options) => new Response(new ReadableStream({
      start(controller) {
        options!.signal!.addEventListener("abort", () => controller.error(new DOMException("aborted", "AbortError")));
      },
    })));
    const dav = createDavFetch({ username: "dummy", password: "dummy", timeoutMs: 20, userAgent: "test", fetchImpl });
    await expect(dav({ method: "GET", url: "https://caldav.icloud.com/item" })).rejects.toThrow(/timed out/);
  });

  it("rejects oversized DAV responses before buffering them", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response("small", { headers: { "content-length": "999999999" } }));
    await expect(fixture(fetchImpl)({ method: "GET", url: "https://contacts.icloud.com/item" })).rejects.toThrow(/size limit/);
  });

  it("redacts credentials from network errors", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockRejectedValue(new Error("failure: dummy-app-password"));
    await expect(fixture(fetchImpl)({ method: "GET", url: "https://caldav.icloud.com/item" })).rejects.not.toThrow(/dummy-app-password/);
  });
});

describe("DAV resources stay within the connected account's collections", () => {
  const collection = "https://p01-caldav.icloud.com/123/calendars/home/";
  it("allows an individual resource inside a discovered collection", () => {
    expect(() => assertDavResourceUrl(`${collection}event.ics`, [collection])).not.toThrow();
  });
  it.each([
    "https://p01-caldav.icloud.com/456/calendars/home/event.ics",
    "https://p02-caldav.icloud.com/123/calendars/home/event.ics",
    "https://p01-caldav.icloud.com/123/calendars/home-other/event.ics",
    "https://p01-caldav.icloud.com/123/calendars/home/../other/event.ics",
    collection, `${collection}subcollection/event.ics`,
  ])("rejects unrelated resources and collection deletion: %s", (href) => {
    expect(() => assertDavResourceUrl(href, [collection])).toThrow(/accessible collection/);
  });

  it("guards calendar read, update, delete and RSVP at the service boundary", async () => {
    const dav = new DavClient(vi.fn(), "https://caldav.icloud.com");
    vi.spyOn(dav, "discoverHome").mockResolvedValue({ principal: "https://caldav.icloud.com/123/", home: collection, inbox: null });
    const service = new CalendarService(buildConfig({ email: "dummy@icloud.com", appPassword: "dummy", env: { ICLOUD_ALLOW_DELETE: "true" } }), dav);
    vi.spyOn(service, "listCalendars").mockResolvedValue([{ href: collection, name: "Home", components: ["VEVENT"], vevent: true }]);
    const get = vi.spyOn(dav, "get");
    const remove = vi.spyOn(dav, "delete");
    const href = "https://p01-caldav.icloud.com/456/calendars/home/event.ics";
    await expect(service.getEvent({ href })).rejects.toThrow(/accessible collection/);
    await expect(service.updateEvent({ href, title: "changed" })).rejects.toThrow(/accessible collection/);
    await expect(service.deleteEvent(href)).rejects.toThrow(/accessible collection/);
    await expect(service.respondToInvitation({ href, partstat: "ACCEPTED" })).rejects.toThrow(/accessible collection/);
    expect(get).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it("guards contact read, update and delete at the service boundary", async () => {
    const dav = new DavClient(vi.fn(), "https://contacts.icloud.com");
    const service = new ContactsService(buildConfig({ email: "dummy@icloud.com", appPassword: "dummy", env: { ICLOUD_ALLOW_DELETE: "true" } }), dav);
    vi.spyOn(service, "listAddressBooks").mockResolvedValue([{ href: "https://contacts.icloud.com/123/book/", name: "Contacts" }]);
    const get = vi.spyOn(dav, "get");
    const remove = vi.spyOn(dav, "delete");
    const href = "https://contacts.icloud.com/456/book/contact.vcf";
    await expect(service.getContact({ href })).rejects.toThrow(/accessible collection/);
    await expect(service.updateContact({ href, fn: "changed" })).rejects.toThrow(/accessible collection/);
    await expect(service.deleteContact(href)).rejects.toThrow(/accessible collection/);
    expect(get).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });
});
