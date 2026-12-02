import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { io as ioClient } from '../../frontend/node_modules/socket.io-client/build/esm/index.js';

import { createApp } from '../src/app.js';
import { attachSocketServer } from '../src/sockets/gameSocket.js';
import { dataStore } from '../src/services/dataStore.js';

let server;
let baseUrl;
let socketUrl;

test.before(async () => {
  dataStore.resetMemory();
  const app = createApp();
  server = http.createServer(app);
  attachSocketServer(server);

  await new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}/api`;
      socketUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

async function jsonFetch(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('Health check responds with ok', async () => {
  const { status, data } = await jsonFetch('/health');
  assert.equal(status, 200);
  assert.equal(data.status, 'ok');
});

test('Auth registration, duplicate conflict, login, profile, level progression, leaderboard, and Socket.IO', async () => {
  // 1. Register
  const reg = await jsonFetch('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      username: 'CelestialTester',
      email: 'tester@eclipse.org',
      password: 'password123',
    }),
  });
  assert.equal(reg.status, 201);
  assert.ok(reg.data.token);
  assert.equal(reg.data.user.username, 'CelestialTester');

  // 2. Duplicate email rejected with 409
  const dup = await jsonFetch('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      username: 'AnotherName',
      email: 'tester@eclipse.org',
      password: 'password123',
    }),
  });
  assert.equal(dup.status, 409);

  // 3. Unauthorized access rejected with 401
  const unauth = await jsonFetch('/player/profile');
  assert.equal(unauth.status, 401);

  // 4. Login
  const login = await jsonFetch('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: 'tester@eclipse.org',
      password: 'password123',
    }),
  });
  assert.equal(login.status, 200);
  const token = login.data.token;
  const authHeader = { Authorization: `Bearer ${token}` };

  // 5. Connect Socket.IO & listen for leaderboard:updated
  const socket = ioClient(socketUrl, {
    auth: { token },
    transports: ['websocket'],
  });

  await new Promise((resolve, reject) => {
    socket.on('connect', resolve);
    socket.on('connect_error', reject);
  });

  const lbPromise = new Promise((resolve) => {
    socket.once('leaderboard:updated', resolve);
  });

  // 6. Start session & submit level 1 completion
  const start = await jsonFetch('/game/sessions/start', {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({ levelId: 1, difficulty: 'easy' }),
  });
  assert.equal(start.status, 201);

  const complete = await jsonFetch('/game/sessions/complete', {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({
      levelId: 1,
      difficulty: 'easy',
      completionTime: 78.4,
      remainingSeconds: 101,
      accuracy: 96,
      falls: 0,
      sessionId: start.data.session._id,
    }),
  });
  assert.equal(complete.status, 200);
  assert.ok(complete.data.score > 2000);
  assert.equal(complete.data.starsEarned, 3);
  assert.ok(complete.data.achievementsUnlocked.some((a) => a.id === 'FIRST_BEACON'));
  assert.ok(complete.data.achievementsUnlocked.some((a) => a.id === 'UMBRA_ADEPT'));

  const updatedLb = await lbPromise;
  assert.ok(Array.isArray(updatedLb));
  assert.equal(updatedLb[0].username, 'CelestialTester');

  // 7. Leaderboard pagination & rank
  const lb = await jsonFetch('/leaderboard?page=1&limit=10');
  assert.equal(lb.status, 200);
  assert.equal(lb.data.items.length, 1);

  const rank = await jsonFetch('/leaderboard/me', { headers: authHeader });
  assert.equal(rank.status, 200);
  assert.equal(rank.data.ranking.rank, 1);

  // 8. Profile & unlocked level 2 check
  const profile = await jsonFetch('/player/profile', { headers: authHeader });
  assert.equal(profile.status, 200);
  assert.ok(profile.data.progress.some((p) => p.levelId === 2 && p.unlocked === true));

  socket.close();
});
