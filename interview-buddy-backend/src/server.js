// Entry point: connect to MongoDB, then start listening. Importing env.js first
// (transitively, via db/app) fails fast if required config is missing.

import app from "./app.js";
import { config } from "./config/env.js";
import { connectDB } from "./config/db.js";

const start = async () => {
  await connectDB();
  app.listen(config.port, () => {
    console.log(
      `[server] SmartPrep API listening on http://localhost:${config.port} (${config.nodeEnv})`,
    );
  });
};

start();
