// Runs the main workflows through the real API and MongoDB.
// Uses a separate `skillswap_test` database on the same server and drops it afterwards.
require("dotenv").config();
const test = require("node:test");
const assert = require("node:assert");
const mongoose = require("mongoose");
const app = require("./app");
const User = require("./models/User");

const TEST_DB = "skillswap_test";
let server;

const dropTestDb = () => {
  assert.strictEqual(mongoose.connection.name, TEST_DB, "refusing to drop any other database");
  return mongoose.connection.dropDatabase();
};

const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(`http://localhost:${server.address().port}/api${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};

const join = async (name, skillsOffered, skillsWanted) => {
  const account = { name, email: `${name}@test.example`, password: "secret1" };
  const { token, user } = (await call("POST", "/auth/register", { body: account })).body;
  await call("PUT", "/users/me", { token, body: { skillsOffered, skillsWanted } });
  return { token, id: user._id, email: user.email };
};

test.before(async () => {
  await mongoose.connect(process.env.MONGO_URI, { dbName: TEST_DB });
  await dropTestDb();
  await User.createIndexes();
  await new Promise((resolve) => (server = app.listen(0, resolve)));
});

test.after(async () => {
  server?.close();
  await dropTestDb();
  await mongoose.disconnect();
});

test("register and log in", async () => {
  const account = { name: "Nila", email: "nila@test.example", password: "secret1" };
  const register = (changes) => call("POST", "/auth/register", { body: { ...account, ...changes } });
  const login = (password) => call("POST", "/auth/login", { body: { email: account.email, password } });

  assert.strictEqual((await register({ name: "" })).status, 400);
  assert.strictEqual((await register({ password: "short" })).status, 400);
  assert.strictEqual((await register({ email: "not-an-email" })).status, 400);

  const created = await register();
  assert.strictEqual(created.status, 201);
  assert.strictEqual(created.body.user.password, undefined);
  assert.strictEqual((await register({ email: "NILA@test.example" })).status, 409);

  assert.strictEqual((await login("wrong-password")).status, 401);
  const { token } = (await login(account.password)).body;
  assert.strictEqual((await call("GET", "/users/me", { token })).body.email, account.email);
});

test("bad requests get a JSON error", async () => {
  assert.strictEqual((await call("GET", "/users/me")).status, 401);
  assert.strictEqual((await call("GET", "/users/me", { token: "fake" })).status, 401);
  assert.strictEqual((await call("GET", "/nothing-here")).status, 404);
  const malformed = await call("POST", "/auth/login", { body: "{oops" });
  assert.strictEqual(malformed.status, 400);
  assert.ok(malformed.body.message);
});

test("profile cleans up skills and ignores protected fields", async () => {
  const { token } = await join("omar", [], []);
  const body = { skillsOffered: [" Chess ", "chess", ""], email: "new@test.example", demo: true };
  const saved = (await call("PUT", "/users/me", { token, body })).body;
  assert.deepStrictEqual(saved.skillsOffered, ["chess"]);
  assert.strictEqual(saved.email, "omar@test.example");
  assert.strictEqual(saved.demo, undefined);
});

test("matches rank two-way swaps first, hide emails and leave out demo accounts", async () => {
  const me = await join("me", ["java"], ["react"]);
  await join("partial", ["react"], ["guitar"]);
  await join("perfect", ["react"], ["java"]);
  const sample = { name: "sample", email: "sample@test.example", password: "x", demo: true };
  await User.create({ ...sample, skillsOffered: ["react"], skillsWanted: ["java"] });

  const matches = (await call("GET", "/users/matches", { token: me.token })).body;
  assert.deepStrictEqual(
    matches.map((m) => [m.user.name, m.type, m.score]),
    [["perfect", "perfect", 9], ["partial", "partial", 2]]
  );
  assert.ok(matches.every((m) => !m.user.email && !m.user.password));
});

test("swap request: send, accept, then share emails", async () => {
  const [sender, receiver] = [await join("sender", ["tennis"], ["piano"]), await join("receiver", ["piano"], ["tennis"])];
  const request = { to: receiver.id, offerSkill: "tennis", wantSkill: "piano" };
  const send = (body) => call("POST", "/swaps", { token: sender.token, body });
  const answer = (who, id) => call("PATCH", `/swaps/${id}`, { token: who.token, body: { status: "accepted" } });
  const senderSees = async () => (await call("GET", "/swaps", { token: sender.token })).body[0].to.email;

  assert.strictEqual((await send({ ...request, to: sender.id })).status, 400);
  assert.strictEqual((await send({ ...request, wantSkill: "" })).status, 400);
  const sent = await send(request);
  assert.strictEqual(sent.status, 201);
  assert.strictEqual((await send(request)).status, 409);

  assert.strictEqual(await senderSees(), undefined);
  assert.strictEqual((await answer(sender, sent.body._id)).status, 403);
  assert.strictEqual((await answer(receiver, sent.body._id)).status, 200);
  assert.strictEqual(await senderSees(), receiver.email);
  assert.strictEqual((await answer(receiver, sent.body._id)).status, 400);
});

test("circle: suggest, start, accept together, then share emails", async () => {
  const a = await join("a", ["sql"], ["yoga"]);
  const b = await join("b", ["french"], ["sql"]);
  const c = await join("c", ["yoga"], ["french"]);
  const outsider = await join("outsider", ["golf"], ["cooking"]);
  const answer = (who, id, status) => call("PATCH", `/circles/${id}`, { token: who.token, body: { status } });
  const suggestions = async () => (await call("GET", "/circles/suggestions", { token: a.token })).body;
  const mine = async () => (await call("GET", "/circles", { token: a.token })).body[0];
  const start = (users) => call("POST", "/circles", { token: a.token, body: { users } });

  assert.deepStrictEqual((await suggestions())[0].members.map((m) => m.skill), ["sql", "french", "yoga"]);
  assert.strictEqual((await start([b.id, outsider.id])).status, 400);
  const id = (await start([b.id, c.id])).body._id;
  assert.strictEqual((await start([b.id, c.id])).status, 409);
  assert.deepStrictEqual(await suggestions(), []);

  assert.strictEqual((await answer(outsider, id, "accepted")).status, 404);
  assert.ok((await mine()).members.every((m) => !m.user.email));
  await Promise.all([answer(b, id, "accepted"), answer(c, id, "accepted")]);
  const circle = await mine();
  assert.strictEqual(circle.status, "accepted");
  assert.deepStrictEqual(circle.members.map((m) => m.user.email), [a.email, b.email, c.email]);
  assert.strictEqual((await answer(b, id, "rejected")).status, 404);
});
