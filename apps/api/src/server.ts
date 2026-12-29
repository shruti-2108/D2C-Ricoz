import { createApp } from "./app";
import { env } from "./config/env";
import { connectDb } from "./lib/db";
connectDb()
  .then(() => createApp().listen(env.PORT, () => console.log(`RICOZ API on :${env.PORT}`)))
  .catch((e) => { console.error("Failed to start:", e.message); process.exit(1); });
