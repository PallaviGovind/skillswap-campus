// Runs the main workflows through the real API (Supertest) and a real MongoDB.
// Uses a separate `skillswap_test` database on the same server and drops it afterwards.
require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const request = require("supertest");
const app = require("./app");
const Rating = require("./models/Rating");
const User = require("./models/User");

const TEST_DB = "skillswap_test";

const dropTestDb = () => {
  if (mongoose.connection.name !== TEST_DB) throw new Error("refusing to drop any other database");
  return mongoose.connection.dropDatabase();
};

// call("post", "/swaps", token, { ... }) sends one request to the API
const call = (method, path, token, body) => {
  const req = request(app)[method](`/api${path}`);
  if (token) req.set("Authorization", `Bearer ${token}`);
  return req.send(body);
};

// Registers a student and fills in the skills
const join = async (name, skillsOffered, skillsWanted) => {
  const account = { name, email: `${name}@test.example`, password: "secret1" };
  const { token, user } = (await call("post", "/auth/register", null, account)).body;
  await call("put", "/users/me", token, { skillsOffered, skillsWanted });
  return { token, id: user._id, email: user.email };
};

const addDemoUser = (name, skillsOffered, skillsWanted) =>
  User.create({ name, email: `${name}@test.example`, password: "x", demo: true, skillsOffered, skillsWanted });

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI, { dbName: TEST_DB });
  await dropTestDb();
  await User.createIndexes();
  await Rating.createIndexes();
});

afterAll(async () => {
  await dropTestDb();
  await mongoose.disconnect();
});

describe("register and login", () => {
  const account = { name: "Nila", email: "nila@test.example", password: "secret1" };
  const register = (changes) => call("post", "/auth/register", null, { ...account, ...changes });

  test("register refuses bad input with a clear message", async () => {
    expect((await register({ name: "" })).status).toBe(400);
    expect((await register({ password: "short" })).body.message).toBe("Password must be 6 to 72 characters");
    expect((await register({ email: "not-an-email" })).body).toEqual({ message: "Invalid email" });
  });

  test("register creates the account and never returns the password", async () => {
    const res = await register();
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.password).toBeUndefined();

    const saved = await User.findOne({ email: account.email });
    expect(saved.password).not.toBe(account.password); // only the bcrypt hash is stored
  });

  test("the same email cannot register twice, also in capital letters", async () => {
    expect((await register({ email: "NILA@test.example" })).status).toBe(409);
  });

  test("login refuses a wrong password and gives a working token for the right one", async () => {
    const login = (password) => call("post", "/auth/login", null, { email: account.email, password });
    expect((await login("wrong-password")).status).toBe(401);

    const { token } = (await login(account.password)).body;
    expect((await call("get", "/users/me", token)).body.email).toBe(account.email);
  });
});

test("every error is JSON with a message", async () => {
  const { token } = await join("gone", [], []);
  await User.deleteOne({ name: "gone" });
  const brokenJson = request(app).post("/api/auth/login").type("json").send("{oops");

  for (const [req, status] of [
    [call("get", "/users/me"), 401],
    [call("get", "/users/me", "fake-token"), 401],
    [call("get", "/users/me", token), 401],
    [call("get", "/nothing-here"), 404],
    [brokenJson, 400],
  ]) {
    const res = await req;
    expect(res.status).toBe(status);
    expect(res.body.message).toBeTruthy();
  }
});

describe("profile", () => {
  test("cleans up skills and ignores protected fields", async () => {
    const { token } = await join("omar", [], []);
    const changes = { skillsOffered: [" Chess ", "chess", ""], email: "new@test.example", demo: true, rating: 5 };
    const saved = (await call("put", "/users/me", token, changes)).body;
    expect(saved.skillsOffered).toEqual(["chess"]);
    expect(saved).toMatchObject({ email: "omar@test.example", rating: 0 });
    expect(saved.demo).toBeUndefined();
  });

  test("refuses bad input", async () => {
    const { token } = await join("olga", [], []);
    const save = (changes) => call("put", "/users/me", token, changes);
    expect((await save({ name: "  " })).body.message).toBe("Name is required");
    expect((await save({ skillsOffered: "java" })).status).toBe(400);
    expect((await save({ skillsWanted: [{ $ne: "" }] })).status).toBe(400);
    expect((await save({ skillsWanted: Array.from({ length: 16 }, (_, i) => `skill ${i}`) })).status).toBe(400);
  });
});

describe("matches", () => {
  test("two-way swaps come first, emails stay hidden, demo accounts are left out", async () => {
    const me = await join("me", ["java"], ["react"]);
    await join("partial", ["react"], ["guitar"]);
    await join("perfect", ["react"], ["java"]);
    await addDemoUser("sample", ["react"], ["java"]);

    const matches = (await call("get", "/users/matches", me.token)).body;
    expect(matches.map((m) => [m.user.name, m.type, m.score, m.percent])).toEqual([
      ["perfect", "perfect", 9, 90],
      ["partial", "partial", 2, 20],
    ]);
    expect(matches.every((m) => !m.user.email && !m.user.password)).toBe(true);
  });

  test("a good rating adds up to one point", async () => {
    const me = await join("rater", ["origami"], ["knitting"]);
    await join("unrated", ["knitting"], []);
    const rated = await join("rated", ["knitting"], []);
    await User.updateOne({ _id: rated.id }, { rating: 5, ratingCount: 1 });

    const matches = (await call("get", "/users/matches", me.token)).body;
    expect(matches.map((m) => [m.user.name, m.score])).toEqual([["rated", 3], ["unrated", 2]]);
  });
});

test("browse finds students by part of a skill, with a filter", async () => {
  const me = await join("browser", [], []);
  await join("cathy", ["c++"], ["drawing"]);
  await join("dev", ["drawing"], ["cooking"]);
  await addDemoUser("demo-artist", ["drawing"], []);
  const names = async (query) => (await call("get", `/users?${query}`, me.token)).body.map((m) => m.user.name);

  expect(await names("skill=DRAW")).toEqual(["cathy", "dev"]);
  expect(await names("skill=draw&show=teaches")).toEqual(["dev"]);
  expect(await names("skill=draw&show=wants")).toEqual(["cathy"]);
  expect(await names(`skill=${encodeURIComponent("c++")}`)).toEqual(["cathy"]);
  expect(await names("")).not.toContain("browser");
  expect((await call("get", "/users?show=everything", me.token)).status).toBe(400);
  expect((await call("get", "/users", me.token)).body.every((m) => !m.user.email)).toBe(true);
});

describe("swap requests and ratings", () => {
  let sender, receiver, outsider, swapId;
  const answer = (who, status) => call("patch", `/swaps/${swapId}`, who.token, { status });
  const rate = (who, body) => call("post", `/swaps/${swapId}/rating`, who.token, body);

  beforeAll(async () => {
    sender = await join("sender", ["tennis"], ["piano"]);
    receiver = await join("receiver", ["piano"], ["tennis"]);
    outsider = await join("outsider", ["golf"], []);
  });

  test("send refuses bad input and a second request", async () => {
    const demo = await addDemoUser("demo-pianist", ["piano"], []);
    const good = { to: receiver.id, offerSkill: "tennis", wantSkill: "piano" };
    const send = (changes) => call("post", "/swaps", sender.token, { ...good, ...changes });

    expect((await send({ to: "not-an-id" })).status).toBe(400);
    expect((await send({ to: sender.id })).status).toBe(400);
    expect((await send({ to: demo.id })).status).toBe(404);
    expect((await send({ offerSkill: "golf" })).status).toBe(400); // not in my profile
    expect((await send({ wantSkill: "golf" })).status).toBe(400); // not in their profile
    expect((await send({ message: "x".repeat(301) })).body.message).toBe("Message is too long");

    const sent = await send();
    expect(sent.status).toBe(201);
    swapId = sent.body._id;
    expect((await send()).status).toBe(409);
  });

  test("only the receiver can accept, and only then emails are shared", async () => {
    const senderSees = async () => (await call("get", "/swaps", sender.token)).body[0].to.email;
    expect(await senderSees()).toBeUndefined();
    expect((await rate(sender, { stars: 5 })).status).toBe(400); // not accepted yet

    expect((await answer(receiver, "maybe")).status).toBe(400);
    expect((await answer(sender, "accepted")).status).toBe(403);
    expect((await answer(receiver, "accepted")).status).toBe(200);
    expect(await senderSees()).toBe(receiver.email);
    expect((await answer(receiver, "rejected")).status).toBe(400); // already answered
  });

  test("both people rate each other once, and the average shows on the profile", async () => {
    expect((await rate(outsider, { stars: 5 })).status).toBe(404);
    expect((await rate(sender, { stars: 6 })).body.message).toBe("Choose 1 to 5 stars");
    expect((await rate(sender, { stars: 4, review: "Very patient" })).status).toBe(201);
    expect((await rate(sender, { stars: 1 })).status).toBe(409);
    expect((await rate(receiver, { stars: 5 })).status).toBe(201);

    expect((await call("get", "/users/me", receiver.token)).body).toMatchObject({ rating: 4, ratingCount: 1 });
    expect((await call("get", "/swaps", sender.token)).body[0].myStars).toBe(4);
    const reviews = (await call("get", `/users/${receiver.id}/reviews`, outsider.token)).body;
    expect(reviews).toMatchObject([{ stars: 4, review: "Very patient", from: { name: "sender" } }]);
  });

  test("the average uses the ratings from all swaps", async () => {
    const swap = { to: receiver.id, offerSkill: "golf", wantSkill: "piano" };
    swapId = (await call("post", "/swaps", outsider.token, swap)).body._id;
    await answer(receiver, "accepted");
    await rate(outsider, { stars: 5 });
    expect((await call("get", "/users/me", receiver.token)).body).toMatchObject({ rating: 4.5, ratingCount: 2 });
  });
});

test("circle: suggest, start, accept together, then share emails", async () => {
  const a = await join("a", ["sql"], ["yoga"]);
  const b = await join("b", ["french"], ["sql"]);
  const c = await join("c", ["yoga"], ["french"]);
  const stranger = await join("stranger", ["golf"], ["cooking"]);
  const answer = (who, id, status) => call("patch", `/circles/${id}`, who.token, { status });
  const suggestions = async () => (await call("get", "/circles/suggestions", a.token)).body;
  const mine = async () => (await call("get", "/circles", a.token)).body[0];
  const start = (users) => call("post", "/circles", a.token, { users });

  expect((await suggestions())[0].members.map((m) => m.skill)).toEqual(["sql", "french", "yoga"]);
  expect((await start([b.id, stranger.id])).status).toBe(400);
  const id = (await start([b.id, c.id])).body._id;
  expect((await start([b.id, c.id])).status).toBe(409);
  expect(await suggestions()).toEqual([]);

  expect((await answer(b, "not-an-id", "accepted")).body).toEqual({ message: "Invalid id" });
  expect((await answer(stranger, id, "accepted")).status).toBe(404);
  expect((await mine()).members.every((m) => !m.user.email)).toBe(true);
  await Promise.all([answer(b, id, "accepted"), answer(c, id, "accepted")]);
  const circle = await mine();
  expect(circle.status).toBe("accepted");
  expect(circle.members.map((m) => m.user.email)).toEqual([a.email, b.email, c.email]);
  expect((await answer(b, id, "rejected")).status).toBe(404);
});
