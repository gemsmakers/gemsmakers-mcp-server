import { createHttpServer } from "./src/remote.js";

const port = Number(process.env.PORT || 3829);
const http = createHttpServer({ trustProxy: process.env.MCP_TRUST_PROXY === "1" });
http.listen(port, "127.0.0.1", () => console.error("MCP listening on loopback port " + port));
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => http.close());
}
