import { createServer } from "http";
import next from "next";
import { Server } from "socket.io";
import { setupSocketHandlers } from "./socket/handler";
import { setupPreviewProxy } from "./services/previewProxy";

const dev = process.env.NODE_ENV !== "production";
const hostname = "0.0.0.0";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    // Handle preview proxy
    if (req.url?.startsWith("/preview/")) {
      setupPreviewProxy(req, res);
      return;
    }
    handle(req, res);
  });

  const io = new Server(httpServer, {
    path: "/api/socket",
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  setupSocketHandlers(io);

  httpServer.listen(port, hostname, () => {
    console.log(`> Mobile Web IDE running at http://${hostname}:${port}`);
  });
});
