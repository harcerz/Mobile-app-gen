import { IncomingMessage, ServerResponse } from "http";
import httpProxy from "http-proxy";

const proxy = httpProxy.createProxyServer({
  ws: true,
  changeOrigin: true,
});

proxy.on("error", (err, _req, res) => {
  console.error("Preview proxy error:", err.message);
  if (res && "writeHead" in res) {
    (res as ServerResponse).writeHead(502, { "Content-Type": "text/html" });
    (res as ServerResponse).end(
      "<html><body style='background:#0a0a0a;color:#888;font-family:monospace;display:flex;align-items:center;justify-content:center;height:100vh;margin:0'><div style='text-align:center'><p>Dev server not ready</p><p style='font-size:12px;color:#555'>Start a dev server in the terminal</p></div></body></html>"
    );
  }
});

// Map of project IDs to dev server ports
const portMap = new Map<string, number>();

export function setPreviewPort(projectId: string, port: number) {
  portMap.set(projectId, port);
}

export function setupPreviewProxy(req: IncomingMessage, res: ServerResponse) {
  // URL format: /preview/{projectId}/...
  const url = req.url || "";
  const match = url.match(/^\/preview\/([^/]+)(\/.*)?$/);

  if (!match) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }

  const projectId = match[1];
  const targetPath = match[2] || "/";

  // Look up port for this project
  const port = portMap.get(projectId);

  if (!port) {
    // Default: try common dev server ports
    const defaultPort = 5173; // Vite default
    req.url = targetPath;
    proxy.web(req, res, {
      target: `http://localhost:${defaultPort}`,
    });
    return;
  }

  req.url = targetPath;
  proxy.web(req, res, {
    target: `http://localhost:${port}`,
  });
}

// Handle WebSocket upgrade for HMR
export function setupPreviewWsProxy(
  req: IncomingMessage,
  socket: import("net").Socket,
  head: Buffer
) {
  const url = req.url || "";
  const match = url.match(/^\/preview\/([^/]+)(\/.*)?$/);

  if (!match) return;

  const projectId = match[1];
  const targetPath = match[2] || "/";
  const port = portMap.get(projectId) || 5173;

  req.url = targetPath;
  proxy.ws(req, socket, head, {
    target: `http://localhost:${port}`,
  });
}
