// npm start: listen on PORT on every interface and serve the API under /api.
import { createApp } from './app.mjs';
import { config } from './config/env.mjs';

// S2: no fallback key. Without JWT_SECRET the server refuses to start.
if (!config.jwtSecret) {
  console.error(
    'JWT_SECRET is not set. Add it to server/.env (see .env.example) and start again.',
  );
  process.exit(1);
}

const server = createApp().listen(config.port, () => {
  console.log(`ClubFlow API listening on port ${server.address().port}`);
});
