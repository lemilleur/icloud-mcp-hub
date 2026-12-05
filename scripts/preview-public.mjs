// Local preview of public HTML and authentication screens. No database or Apple requests.
import { createServer } from "node:http";
import { createPortalHandler } from "../dist/portal/http.js";
const origin = "http://127.0.0.1:8790";
const handler = createPortalHandler(
  { session: async () => null },
  { publicUrl: origin, csrfKey: new Uint8Array(32) },
  async () => new Response("Unauthorized", { status: 401 }),
);
createServer(async (request, response) => {
  if (!["GET", "HEAD"].includes(request.method)) {
    response.writeHead(405);
    response.end("Public preview is read-only");
    return;
  }
  const result = await handler(
    new Request(new URL(request.url, origin), {
      method: request.method,
      headers: request.headers,
    }),
    "local-preview",
  );
  response.writeHead(result.status, Object.fromEntries(result.headers));
  response.end(Buffer.from(await result.arrayBuffer()));
}).listen(8790, "127.0.0.1");
