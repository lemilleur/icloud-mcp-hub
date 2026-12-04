import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as NodeReadableStream } from "node:stream/web";
import { handleFetch, pruneHostedSessions, type HostedRuntime } from "./http.js";
import { structuredLog } from "./log.js";

function headerValue(value: string | string[] | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  return Array.isArray(value) ? value.join(", ") : value;
}

export async function nodeToFetchRequest(
  req: IncomingMessage,
  maxBodyBytes: number,
): Promise<Request> {
  const host = headerValue(req.headers.host) ?? "127.0.0.1";
  const url = `http://${host}${req.url ?? "/"}`;
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    const normalised = headerValue(value);
    if (normalised !== undefined) {
      headers.set(key, normalised);
    }
  }
  if (req.method === "GET" || req.method === "HEAD") {
    return new Request(url, { method: req.method, headers });
  }
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.byteLength;
    if (total > maxBodyBytes) {
      req.resume();
      const error = new Error("Request body too large.");
      error.name = "PayloadTooLarge";
      throw error;
    }
    chunks.push(buf);
  }
  return new Request(url, {
    method: req.method,
    headers,
    body: Buffer.concat(chunks),
  });
}

export async function writeNodeResponse(res: ServerResponse, response: Response): Promise<void> {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    res.setHeader(key, value);
  });
  if (response.headers.get("content-type")?.startsWith("text/event-stream")) res.flushHeaders();
  if (response.body) await pipeline(Readable.fromWeb(response.body as NodeReadableStream<Uint8Array>), res);
  else res.end();
}

export function startNodeHttpServer(
  runtime: HostedRuntime,
  options: { bind: string; port: number; handler?: (request: Request, peer: string) => Promise<Response>; trustProxy?: boolean },
): Promise<{ close: () => Promise<void>; url: string }> {
  const server = createServer((req, res) => {
    void (async () => {
      try {
        const request = await nodeToFetchRequest(req, runtime.maxBodyBytes);
        const forwarded = options.trustProxy ? request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() : undefined;
        const peer = forwarded || req.socket.remoteAddress || "unknown";
        const response = await (options.handler ? options.handler(request, peer) : handleFetch(request, runtime, peer));
        await writeNodeResponse(res, response);
      } catch (error) {
        if (error instanceof Error && error.name === "PayloadTooLarge") {
          res.statusCode = 413;
          res.setHeader("content-type", "application/json");
          res.end(JSON.stringify({ error: "Request body too large." }));
          return;
        }
        if (res.headersSent || res.destroyed) {
          res.destroy();
          return;
        }
        structuredLog("http_error");
        res.statusCode = 500;
        res.setHeader("content-type", "application/json");
        res.end(JSON.stringify({ error: "Internal error." }));
      }
    })();
  });
  const sweep = setInterval(() => { void pruneHostedSessions(runtime); }, 60_000);
  sweep.unref();
  server.on("close", () => { clearInterval(sweep); });
  server.headersTimeout = 10_000;
  server.requestTimeout = 30_000;
  server.keepAliveTimeout = 5_000;

  return new Promise((resolve, reject) => {
    server.on("error", reject);
    server.listen(options.port, options.bind, () => {
      const address = server.address();
      const port = address && typeof address === "object" ? address.port : options.port;
      const url = `http://${options.bind.includes(":") ? `[${options.bind}]` : options.bind}:${port}`;
      structuredLog("listening", { url, platform: runtime.platform });
      resolve({
        url,
        close: async () => {
          clearInterval(sweep);
          await Promise.allSettled([...(runtime.sessions?.values() ?? [])].map(async (session) => {
            await session.app.session?.close();
            await session.app.server.close();
          }));
          return new Promise((done, fail) => {
            server.close((err) => (err ? fail(err) : done()));
          });
        },
      });
    });
  });
}
