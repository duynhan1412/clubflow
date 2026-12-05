// npm start: listen on PORT on every interface and serve the API under /api.
import { createApp } from './app.mjs';
import { config } from './config/env.mjs';

const server = createApp().listen(config.port, () => {
  console.log(`ClubFlow API listening on port ${server.address().port}`);
});
