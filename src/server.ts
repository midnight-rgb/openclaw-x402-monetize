import { createApp } from "./app.js";

const { app, config } = createApp();

app.listen(config.port, () => {
  console.log(`openclaw-x402-monetize listening on http://localhost:${config.port}`);
});

