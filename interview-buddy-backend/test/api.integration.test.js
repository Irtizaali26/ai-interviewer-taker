// End-to-end API integration test: boots the real Express app against a
// throwaway MongoDB database and walks the whole user journey over HTTP —
// auth → profile → interview → transcript → end → report → replay →
// progress → history filters → delete — plus ownership and validation errors.
//
// Uses TEST_MONGODB_URI (default: local mongod, database smartprep_test).
// External services are switched off so the fallbacks are what gets tested:
// model service unreachable → JS scorer, no Gemini → rule segmentation,
// browser-captured replay timings, and a local fake of the VAPI REST API
// stands in for the real one (recording + timestamp capture). Skips cleanly
// when no MongoDB is reachable.
//
// Run: npm test   (or: npm run test:integration)

import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";

// Fake VAPI API: GET /call/:id returns an ended call with a recording and
// timestamped messages, mirroring the fields replay.service reads.
// The artifact URL is private storage; /mono-recording 302s to a presigned copy.
const FAKE_RECORDING = "https://storage.example/recordings/call-ok.mp3";
const FAKE_SIGNED_RECORDING = "https://storage.example/recordings/call-ok.mp3?X-Amz-Signature=abc";
const fakeVapi = http.createServer((req, res) => {
  if (req.headers.authorization !== "Bearer fake-vapi-key") {
    res.writeHead(401).end();
    return;
  }
  if (req.url === "/call/call-ok/mono-recording") {
    res.writeHead(302, { Location: FAKE_SIGNED_RECORDING }).end("Found");
    return;
  }
  if (req.url !== "/call/call-ok") {
    res.writeHead(404, { "Content-Type": "application/json" }).end('{"message":"not found"}');
    return;
  }
  const t0 = Date.parse("2026-10-25T10:00:00Z");
  res.writeHead(200, { "Content-Type": "application/json" }).end(
    JSON.stringify({
      id: "call-ok",
      status: "ended",
      startedAt: new Date(t0).toISOString(),
      endedAt: new Date(t0 + 45_000).toISOString(),
      artifact: {
        recording: { mono: { combinedUrl: FAKE_RECORDING } },
        messages: [
          { role: "system", message: "prompt", time: t0, endTime: t0, secondsFromStart: 0 },
          { role: "bot", message: "Tell me about yourself.", time: t0 + 500, endTime: t0 + 3000, secondsFromStart: 0.5 },
          { role: "user", message: "I study computer science.", time: t0 + 4000, endTime: t0 + 9000, secondsFromStart: 4 },
        ],
      },
    }),
  );
});
await new Promise((resolve) => fakeVapi.listen(0, "127.0.0.1", resolve));

process.env.NODE_ENV = "test";
process.env.MONGODB_URI = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/smartprep_test";
process.env.JWT_SECRET = "integration-test-secret";
process.env.MODEL_SERVICE_URL = "http://127.0.0.1:9"; // nothing listens here → fallback scorer
process.env.MODEL_SERVICE_TIMEOUT_MS = "2000";
process.env.GEMINI_API_KEY = "";
process.env.VAPI_PRIVATE_KEY = "fake-vapi-key";
// Deterministic OAuth config (the real provider is never contacted).
process.env.GOOGLE_CLIENT_ID = "test-google-client";
process.env.GOOGLE_CLIENT_SECRET = "test-google-secret";
process.env.CLIENT_ORIGIN = "http://web.test";
process.env.MOBILE_OAUTH_REDIRECT = "smartprep://oauth";
process.env.VAPI_API_URL = `http://127.0.0.1:${fakeVapi.address().port}`;

const mongoose = (await import("mongoose")).default;

let available = true;
try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 2000 });
  if (!mongoose.connection.name.includes("test")) {
    throw new Error(`refusing to run against non-test database "${mongoose.connection.name}"`);
  }
} catch (err) {
  available = false;
  console.warn(`[integration] skipped — MongoDB not available (${err.message})`);
}

const { default: app } = await import("../src/app.js");

let server;
let base;

const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, body: json };
};

const waitFor = async (fn, { timeoutMs = 10000, intervalMs = 200 } = {}) => {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const value = await fn();
    if (value) return value;
    if (Date.now() > deadline) throw new Error("timed out waiting for condition");
    await new Promise((r) => setTimeout(r, intervalMs));
  }
};

describe("SmartPrep API (integration)", { skip: !available }, () => {
  const alice = { name: "Alice Test", email: "alice@test.smartprep", password: "Password123" };
  const bob = { name: "Bob Test", email: "bob@test.smartprep", password: "Password123" };
  let aliceToken;
  let bobToken;
  let sessionId;

  before(async () => {
    await mongoose.connection.dropDatabase();
    await new Promise((resolve) => {
      server = app.listen(0, resolve);
    });
    base = `http://127.0.0.1:${server.address().port}/api`;
  });

  after(async () => {
    await new Promise((resolve) => server?.close(resolve));
    await new Promise((resolve) => fakeVapi.close(resolve));
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  test("health reports the database connected", async () => {
    const res = await call("GET", "/health");
    assert.equal(res.status, 200);
    assert.equal(res.body.data.db, "connected");
  });

  test("register, duplicate email, bad login, login, me", async () => {
    let res = await call("POST", "/auth/register", { body: alice });
    assert.equal(res.status, 201);
    assert.ok(res.body.data.token);
    assert.equal(res.body.data.user.passwordHash, undefined, "hash must never be returned");

    res = await call("POST", "/auth/register", { body: alice });
    assert.equal(res.status, 409);

    res = await call("POST", "/auth/login", { body: { email: alice.email, password: "wrong-password" } });
    assert.equal(res.status, 401);

    res = await call("POST", "/auth/login", { body: { email: alice.email, password: alice.password } });
    assert.equal(res.status, 200);
    aliceToken = res.body.data.token;

    res = await call("GET", "/auth/me", { token: aliceToken });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.user.email, alice.email);

    res = await call("POST", "/auth/register", { body: bob });
    bobToken = res.body.data.token;

    res = await call("GET", "/auth/me");
    assert.equal(res.status, 401);
  });

  test("profile completion flag flips once required fields are present", async () => {
    let res = await call("GET", "/profile", { token: aliceToken });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.user.isProfileComplete, false);

    res = await call("PUT", "/profile", {
      token: aliceToken,
      body: {
        academicBackground: "BS Computer Science",
        targetRoles: ["Backend Engineer"],
        preferredDomains: ["python", "hr"],
      },
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.user.isProfileComplete, true);

    res = await call("PUT", "/profile", { token: aliceToken, body: { preferredDomains: ["cooking"] } });
    assert.equal(res.status, 400);
  });

  test("create → transcript with replay turns → end", async () => {
    let res = await call("POST", "/interviews", {
      token: aliceToken,
      body: { type: "hr", persona: "friendly", difficulty: "easy" },
    });
    assert.equal(res.status, 201);
    sessionId = res.body.data.session._id;
    assert.equal(res.body.data.session.status, "created");

    res = await call("POST", `/interviews/${sessionId}/transcript`, {
      token: aliceToken,
      body: {
        entries: [
          {
            order: 0,
            question: "Tell me about a time you resolved a conflict in your team.",
            answerText:
              "In my final year project two teammates disagreed about the database design. I set up a meeting, " +
              "we listed the trade-offs, agreed on MongoDB, and delivered the milestone on time.",
            durationSec: 14,
          },
          {
            order: 1,
            question: "What is your biggest weakness?",
            answerText: "I sometimes over-prepare, so I now timebox my research and ask for feedback earlier.",
            durationSec: 8,
          },
        ],
        turns: [
          { role: "assistant", text: "Tell me about a time you resolved a conflict in your team.", startSec: 0.5, endSec: 4 },
          { role: "user", text: "In my final year project two teammates disagreed...", startSec: 5, endSec: 19 },
          { role: "assistant", text: "What is your biggest weakness?", startSec: 20, endSec: 22 },
          { role: "user", text: "I sometimes over-prepare...", startSec: 23, endSec: 31 },
        ],
        durationSec: 40,
      },
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.session.status, "in_progress");
    assert.equal(res.body.data.transcript.length, 2);

    res = await call("POST", `/interviews/${sessionId}/end`, {
      token: aliceToken,
      body: { status: "completed" },
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.session.status, "completed");

    // A second end must not downgrade a finished session.
    res = await call("POST", `/interviews/${sessionId}/end`, {
      token: aliceToken,
      body: { status: "interrupted" },
    });
    assert.equal(res.body.data.session.status, "completed");
  });

  test("report card is generated with the fallback scorer", async () => {
    const report = await waitFor(async () => {
      const res = await call("GET", `/reports/${sessionId}`, { token: aliceToken });
      return res.body?.data?.report ?? null;
    });
    assert.ok(report.perQuestion.length >= 1);
    for (const key of ["overallScore", "relevanceScore", "keywordScore", "fluencyScore"]) {
      assert.ok(report[key] >= 0 && report[key] <= 100, `${key} in range`);
    }
  });

  test("replay returns the browser-captured timeline", async () => {
    const res = await call("GET", `/interviews/${sessionId}/replay`, { token: aliceToken });
    assert.equal(res.status, 200);
    const { replay, session } = res.body.data;
    assert.equal(session.type, "hr");
    assert.equal(replay.source, "client");
    assert.equal(replay.recordingUrl, null);
    assert.equal(replay.turns.length, 4);
    assert.equal(replay.durationSec, 40);
    assert.ok(typeof res.body.data.reportScore === "number");
  });

  test("replay falls back to an estimated timeline when no timings were saved", async () => {
    let res = await call("POST", "/interviews", {
      token: aliceToken,
      body: { type: "python", persona: "technical", difficulty: "medium" },
    });
    const id = res.body.data.session._id;
    await call("POST", `/interviews/${id}/transcript`, {
      token: aliceToken,
      body: { entries: [{ order: 0, question: "What is a decorator?", answerText: "A function that wraps another." }] },
    });
    res = await call("GET", `/interviews/${id}/replay`, { token: aliceToken });
    assert.equal(res.body.data.replay.source, "estimated");
    assert.equal(res.body.data.replay.turns.length, 2);
  });

  test("replay upgrades to the VAPI recording + exact timestamps when the call is available", async () => {
    let res = await call("POST", "/interviews", {
      token: aliceToken,
      body: { type: "hr", persona: "strict", difficulty: "hard" },
    });
    const id = res.body.data.session._id;
    await call("POST", `/interviews/${id}/transcript`, {
      token: aliceToken,
      body: {
        entries: [{ order: 0, question: "Tell me about yourself.", answerText: "I study computer science." }],
        turns: [
          { role: "assistant", text: "Tell me about yourself.", startSec: 1, endSec: 3 },
          { role: "user", text: "I study computer science.", startSec: 4, endSec: 8 },
        ],
        durationSec: 40,
      },
    });
    await call("POST", `/interviews/${id}/end`, {
      token: aliceToken,
      body: { status: "completed", vapiCallId: "call-ok" },
    });

    res = await call("GET", `/interviews/${id}/replay`, { token: aliceToken });
    const { replay } = res.body.data;
    assert.equal(replay.source, "vapi");
    // Players get the fresh presigned link, never the private artifact URL.
    assert.equal(replay.recordingUrl, FAKE_SIGNED_RECORDING);
    assert.equal(replay.durationSec, 45);
    assert.deepEqual(
      replay.turns.map((t) => [t.role, t.startSec, t.endSec]),
      [
        ["assistant", 0.5, 3],
        ["user", 4, 9],
      ],
    );

    // An unknown call keeps the browser timeline instead of failing.
    res = await call("POST", "/interviews", {
      token: aliceToken,
      body: { type: "hr", persona: "strict", difficulty: "hard" },
    });
    const other = res.body.data.session._id;
    await call("POST", `/interviews/${other}/transcript`, {
      token: aliceToken,
      body: {
        entries: [{ order: 0, question: "Q", answerText: "A answer" }],
        turns: [{ role: "assistant", text: "Q", startSec: 0, endSec: 1 }],
      },
    });
    await call("POST", `/interviews/${other}/end`, {
      token: aliceToken,
      body: { status: "completed", vapiCallId: "call-missing" },
    });
    res = await call("GET", `/interviews/${other}/replay`, { token: aliceToken });
    assert.equal(res.body.data.replay.source, "client");

    // Clean up so the progress / history counts below stay simple.
    await call("DELETE", `/interviews/${id}`, { token: aliceToken });
    await call("DELETE", `/interviews/${other}`, { token: aliceToken });
  });

  test("progress summarises scored sessions", async () => {
    const res = await call("GET", "/progress", { token: aliceToken });
    assert.equal(res.status, 200);
    const p = res.body.data;
    assert.equal(p.totals.sessions, 2);
    assert.equal(p.totals.scored, 1);
    assert.equal(p.timeline.length, 1);
    assert.equal(p.byType[0].type, "hr");
    assert.equal(p.activity.length, 8);
  });

  test("history list filters, paginates and validates its query", async () => {
    let res = await call("GET", "/interviews?type=hr", { token: aliceToken });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.total, 1);
    assert.equal(res.body.data.sessions[0].report !== null, true);

    res = await call("GET", "/interviews?limit=1&page=2", { token: aliceToken });
    assert.equal(res.body.data.sessions.length, 1);
    assert.equal(res.body.data.pages, 2);

    res = await call("GET", "/interviews?status=in_progress", { token: aliceToken });
    assert.equal(res.body.data.total, 1);

    res = await call("GET", "/interviews?type=astrology", { token: aliceToken });
    assert.equal(res.status, 400);
  });

  test("another user can't read, replay, score or delete the session", async () => {
    for (const [method, path] of [
      ["GET", `/interviews/${sessionId}`],
      ["GET", `/interviews/${sessionId}/replay`],
      ["GET", `/reports/${sessionId}`],
      ["DELETE", `/interviews/${sessionId}`],
    ]) {
      const res = await call(method, path, { token: bobToken });
      assert.equal(res.status, 404, `${method} ${path} must 404 for a foreign user`);
    }
    const res = await call("GET", "/interviews", { token: bobToken });
    assert.equal(res.body.data.total, 0);
  });

  test("delete removes the session and its transcript, report and code", async () => {
    let res = await call("POST", `/interviews/${sessionId}/code`, {
      token: aliceToken,
      body: { code: "def add(a, b):\n    return a + b", language: "python", question: "Add two numbers" },
    });
    assert.equal(res.status, 201);

    res = await call("DELETE", `/interviews/${sessionId}`, { token: aliceToken });
    assert.equal(res.status, 200);

    res = await call("GET", `/interviews/${sessionId}`, { token: aliceToken });
    assert.equal(res.status, 404);

    const sid = new mongoose.Types.ObjectId(sessionId);
    for (const name of ["transcripts", "reportcards", "codesubmissions"]) {
      assert.equal(await mongoose.connection.collection(name).countDocuments({ session: sid }), 0, name);
    }
  });

  test("malformed ids and unknown routes return the error envelope", async () => {
    let res = await call("GET", "/interviews/not-an-id", { token: aliceToken });
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);

    res = await call("GET", "/does-not-exist");
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });

  test("OAuth returns to the app's deep link only when started by the app", async () => {
    const start = async (query = "") => {
      const res = await fetch(`${base}/auth/google${query}`, { redirect: "manual" });
      const cookies = res.headers.getSetCookie().map((c) => c.split(";")[0]);
      return { res, cookies };
    };
    const callback = async (cookies, state) => {
      const res = await fetch(`${base}/auth/google/callback?code=x&state=${state}`, {
        redirect: "manual",
        headers: { cookie: cookies.join("; ") },
      });
      return res.headers.get("location");
    };

    // Started by the Android app: remembered, and failures come back to smartprep://oauth.
    let { res, cookies } = await start("?client=mobile");
    assert.equal(res.status, 302);
    assert.match(res.headers.get("location"), /^https:\/\/accounts\.google\.com\//);
    assert.ok(cookies.includes("oauth_client=mobile"));
    let location = await callback(cookies, "wrong-state");
    assert.equal(location, "smartprep://oauth?error=invalid_state");

    // Started by the website: unchanged, returns to the web app.
    ({ res, cookies } = await start());
    assert.ok(!cookies.includes("oauth_client=mobile"));
    location = await callback(cookies, "wrong-state");
    assert.equal(location, "http://web.test/oauth/callback?error=invalid_state");
  });

  test("credential endpoints are rate limited", async () => {
    let last;
    for (let i = 0; i < 25; i += 1) {
      last = await call("POST", "/auth/login", { body: { email: "nobody@test.smartprep", password: "x" } });
      if (last.status === 429) break;
    }
    assert.equal(last.status, 429);
  });
});
