import path from "node:path";
import express from "express";
import { createApp } from "./app";

const app = createApp();
const port = Number(process.env.PORT ?? 3000);

if (process.env.NODE_ENV !== "development") {
  const dist = path.resolve("dist");
  app.use(express.static(dist, { index: false }));
  app.get("/{*path}", (_req, res) => res.sendFile(path.join(dist, "index.html")));
} else {
  const { createServer } = await import("vite");
  const vite = await createServer({ server: { middlewareMode: true } });
  app.use(vite.middlewares);
}

app.listen(port, () => console.log(`A.M.U Courriers is running at http://localhost:${port}`));
