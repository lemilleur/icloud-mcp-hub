import { redactError } from "../redact.js";

export interface DavRequest {
  method: string;
  url: string;
  headers?: Record<string, string>;
  body?: string;
  depth?: "0" | "1" | "infinity";
}

export interface DavResponse {
  url: string;
  status: number;
  headers: Record<string, string>;
  text: string;
}

export type DavFetch = (request: DavRequest) => Promise<DavResponse>;

const ICLOUD_DAV_HOST = /^(?:(?:caldav|contacts)|p\d+-(?:caldav|contacts))\.icloud\.com$/u;
const MAX_DAV_RESPONSE_BYTES = 16 * 1024 * 1024;

/** Validate every URL, including discovery hrefs and each redirect, before adding credentials. */
export function assertIcloudDavUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Invalid iCloud DAV URL.");
  }
  if (
    url.protocol !== "https:" || !ICLOUD_DAV_HOST.test(url.hostname) ||
    url.port !== "" || url.username || url.password || url.search || url.hash ||
    raw.includes("\\") || /%(?:2f|5c|25)/iu.test(url.pathname)
  ) {
    throw new Error("Refusing a DAV URL outside the trusted iCloud HTTPS endpoints.");
  }
  return url;
}

/** Only individual resources in collections discovered for this Apple account are allowed. */
export function assertDavResourceUrl(raw: string, collections: readonly string[]): void {
  const target = assertIcloudDavUrl(raw);
  const owned = collections.some((href) => {
    const collection = assertIcloudDavUrl(href);
    const prefix = collection.pathname.endsWith("/") ? collection.pathname : `${collection.pathname}/`;
    if (target.origin !== collection.origin || !target.pathname.startsWith(prefix)) return false;
    const resource = target.pathname.slice(prefix.length);
    return resource.length > 0 && !resource.includes("/");
  });
  if (!owned) throw new Error("DAV resource does not belong to an accessible collection on this account.");
}

async function limitedResponseText(response: Response): Promise<string> {
  if (Number(response.headers.get("content-length")) > MAX_DAV_RESPONSE_BYTES) {
    await response.body?.cancel();
    throw new Error("DAV response exceeds the size limit.");
  }
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_DAV_RESPONSE_BYTES) {
        await reader.cancel();
        throw new Error("DAV response exceeds the size limit.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return new TextDecoder().decode(bytes);
}

export function headerMap(headers: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  headers.forEach((value, key) => {
    out[key.toLowerCase()] = value;
  });
  return out;
}

function basicAuth(user: string, password: string): string {
  const bytes = new TextEncoder().encode(`${user}:${password}`);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return `Basic ${btoa(binary)}`;
}

export function createDavFetch(options: {
  username: string;
  password: string;
  timeoutMs: number;
  userAgent: string;
  fetchImpl?: typeof fetch;
}): DavFetch {
  const fetchImpl = options.fetchImpl ?? fetch;
  return async (request: DavRequest): Promise<DavResponse> => {
    let url = assertIcloudDavUrl(request.url).toString();
    const authorization = basicAuth(options.username, options.password);
    for (let hop = 0; hop < 8; hop += 1) {
      const headers = new Headers(request.headers);
      assertIcloudDavUrl(url);
      headers.set("Authorization", authorization);
      headers.set("User-Agent", options.userAgent);
      if (request.depth !== undefined) {
        headers.set("Depth", request.depth);
      }
      if (request.body !== undefined && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/xml; charset=utf-8");
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), options.timeoutMs);
      try {
        const response = await fetchImpl(url, {
          method: request.method,
          headers,
          body: request.body,
          redirect: "manual",
          signal: controller.signal,
        });

        const location = response.headers.get("location");
        if (location && [301, 302, 303, 307, 308].includes(response.status)) {
          await response.body?.cancel();
          url = assertIcloudDavUrl(new URL(location, url).toString()).toString();
          continue;
        }

        const text = await limitedResponseText(response);
        const davResponse: DavResponse = {
          url,
          status: response.status,
          headers: headerMap(response.headers),
          text,
        };
        if (response.status === 401 || response.status === 403) {
          throw new Error(
            "iCloud DAV authentication failed. Use an Apple app-specific password from https://account.apple.com (Sign-In and Security → App-Specific Passwords), not your regular Apple ID password.",
          );
        }
        const surfaced = text + JSON.stringify(davResponse.headers);
        if ([options.password, authorization].some((secret) => secret && surfaced.includes(secret))) {
          throw new Error("Refusing to surface a DAV response that contained credentials.");
        }
        return davResponse;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const safeError = redactError(error, [options.password, authorization]);
        if (message.toLowerCase().includes("abort")) {
          safeError.message = "CalDAV/CardDAV request timed out.";
        }
        throw safeError;
      } finally {
        clearTimeout(timer);
      }

    }
    throw new Error("Too many HTTP redirects during CalDAV/CardDAV discovery.");
  };
}

export function assertOk(response: DavResponse, action: string): void {
  if (response.status >= 200 && response.status < 300) {
    return;
  }
  const snippet = response.text.replace(/\s+/gu, " ").slice(0, 180);
  throw new Error(`${action} failed (HTTP ${response.status})${snippet ? `: ${snippet}` : "."}`);
}
