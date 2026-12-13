// Checks the security settings. These requests stop before the database, so none is needed.
const request = require("supertest");
const app = require("./app");

test("helmet adds security headers, and only our website may call the API", async () => {
  const res = await request(app).get("/api/users/me").set("Origin", "https://evil.example");
  expect(res.headers["x-content-type-options"]).toBe("nosniff");
  expect(res.headers["x-powered-by"]).toBeUndefined();
  // The browser blocks every website except the one named here
  expect(res.headers["access-control-allow-origin"]).toBe(process.env.CLIENT_URL || "http://localhost:5173");
});

test("login is blocked after 20 failed tries", async () => {
  const tryLogin = () => request(app).post("/api/auth/login").send({});
  for (let i = 0; i < 20; i++) expect((await tryLogin()).status).toBe(400);

  const blocked = await tryLogin();
  expect(blocked.status).toBe(429);
  expect(blocked.body.message).toMatch(/Too many failed attempts/);
});
