import { createServer } from "node:http";
import { Readable } from "node:stream";
import worker from "./src/index.js";

const PORT = Number(process.env.PORT || 3000);
const env = {
  UPSTREAM_ORIGIN: process.env.UPSTREAM_ORIGIN || "https://rbc27.pages.dev",
  GITHUB_RAW_BASE: process.env.GITHUB_RAW_BASE ||
    "https://raw.githubusercontent.com/fzbgthg2ys-collab/RBC27_plus/main"
};

createServer(async (incoming, outgoing) => {
  try {
    const protocol = incoming.headers["x-forwarded-proto"] || "https";
    const host = incoming.headers.host || "localhost";
    const url = new URL(incoming.url || "/", `${protocol}://${host}`);
    const headers = new Headers();
    for (const [key, value] of Object.entries(incoming.headers)) {
      if (value !== undefined && !["host", "connection", "transfer-encoding"].includes(key.toLowerCase())) {
        headers.set(key, Array.isArray(value) ? value.join(", ") : value);
      }
    }

    const method = (incoming.method || "GET").toUpperCase();
    const init = { method, headers };
    if (!["GET", "HEAD"].includes(method)) {
      init.body = Readable.toWeb(incoming);
      init.duplex = "half";
    }

    const response = await worker.fetch(new Request(url, init), env);
    const responseHeaders = Object.fromEntries(response.headers.entries());
    for (const name of ["connection", "transfer-encoding", "content-length"]) {
      delete responseHeaders[name];
    }
    outgoing.writeHead(response.status, responseHeaders);
    if (!response.body || method === "HEAD") {
      outgoing.end();
      return;
    }
    Readable.fromWeb(response.body).pipe(outgoing);
  } catch (error) {
    console.error("[RBC27+] Render adapter error:", error);
    if (!outgoing.headersSent) outgoing.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
    outgoing.end("RBC27+ server error");
  }
}).listen(PORT, "0.0.0.0", () => {
  console.log(`RBC27+ listening on port ${PORT}`);
});
