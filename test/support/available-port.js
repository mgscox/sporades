import { randomInt } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:net";

// For servers that must be told their port before they start. The port stays free
// only until someone else binds it, so choose it below the ranges from which
// Linux (32768+) and macOS (49152+) serve listen(0) and outgoing connections.
// Otherwise a parallel test can be given the same port before the server starts.
export async function getAvailablePort() {
  while (true) {
    const port = randomInt(20_000, 32_768);
    const server = createServer();
    try {
      server.listen(port);
      await once(server, "listening");
    } catch (error) {
      if (error.code === "EADDRINUSE") continue;
      throw error;
    }
    server.close();
    await once(server, "close");
    return port;
  }
}
