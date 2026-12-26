import http from "http";
import { config } from "./config.js";
import { prisma } from "./lib/prisma.js";
import { createApp } from "./app.js";
import { attachWebSocket } from "./ws/hub.js";
import { resumeSimulators, ensureDemoMatch } from "./services/engineService.js";

const app = createApp();
const server = http.createServer(app);
attachWebSocket(server);

async function main() {
  await prisma.$connect();
  await resumeSimulators();
  await ensureDemoMatch();
  server.listen(config.port, () => {
    console.log(`[krikbuzz] API on http://localhost:${config.port}  WS on /ws`);
  });
}

main().catch((error) => {
  console.error("[krikbuzz] failed to start:", error);
  process.exit(1);
});

// Graceful shutdown: stop accepting connections, drain, disconnect DB.
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    console.log(`[krikbuzz] ${signal} received — shutting down`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  });
}
