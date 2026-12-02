import { connectDatabase } from '../src/config/database.js';
import { createApp } from '../src/app.js';

const app = createApp();

export default async function handler(req, res) {
  try {
    await connectDatabase();
  } catch {
    // Falls back gracefully to in-memory store if database connection fails
  }
  return app(req, res);
}
