import { test, expect } from "bun:test";

const BASE = "http://localhost:25000/api/auth";

const email = `testuser_${Date.now()}@example.com`;
const password = "Password123!";

let cookies = "";

function extractCookies(res: Response): string {
  return res.headers.getSetCookie?.().join("; ") ?? "";
}

test("POST /signup — creates a new user", async () => {
  const res = await fetch(`${BASE}/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const body = await res.json() as any;

  expect(res.status).toBe(201);
  expect(body.success).toBe(true);
  expect(body.user.email).toBe(email);
  expect(res.headers.get("set-cookie")).toContain("access_token");
  expect(res.headers.get("set-cookie")).toContain("refresh_token");
});

test("POST /signup — duplicate email returns 409", async () => {
  const res = await fetch(`${BASE}/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  expect(res.status).toBe(409);
});

test("POST /signup — missing fields returns 400", async () => {
  const res = await fetch(`${BASE}/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });

  expect(res.status).toBe(400);
});


test("POST /login — valid credentials returns tokens", async () => {
  const res = await fetch(`${BASE}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const body = await res.json() as any;

  expect(res.status).toBe(200);
  expect(body.success).toBe(true);
  expect(body.user.email).toBe(email);

  // Save cookies for refresh + logout tests
  cookies = extractCookies(res);
  expect(cookies).toContain("access_token");
  expect(cookies).toContain("refresh_token");
});

test("POST /login — wrong password returns 401", async () => {
  const res = await fetch(`${BASE}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "WrongPassword!" }),
  });

  expect(res.status).toBe(401);
});

test("POST /login — unknown email returns 401", async () => {
  const res = await fetch(`${BASE}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "nobody@nowhere.com", password }),
  });

  expect(res.status).toBe(401);
});


test("POST /refresh — valid refresh token issues new tokens", async () => {
  const res = await fetch(`${BASE}/refresh`, {
    method: "POST",
    headers: { Cookie: cookies },
  });

  const body = await res.json() as any;

  expect(res.status).toBe(200);
  expect(body.success).toBe(true);

  // Update cookies — old refresh token is now rotated
  cookies = extractCookies(res);
  expect(cookies).toContain("refresh_token");
});

test("POST /refresh — no cookie returns 401", async () => {
  const res = await fetch(`${BASE}/refresh`, { method: "POST" });

  expect(res.status).toBe(401);
});

test("POST /logout — clears session and returns success", async () => {
  const res = await fetch(`${BASE}/logout`, {
    method: "POST",
    headers: { Cookie: cookies },
  });

  const body = await res.json() as any;

  expect(res.status).toBe(200);
  expect(body.success).toBe(true);
});

test("POST /refresh — after logout, refresh token is invalid", async () => {
  // The refresh token from the previous session should be deleted from Redis
  const res = await fetch(`${BASE}/refresh`, {
    method: "POST",
    headers: { Cookie: cookies },
  });

  expect(res.status).toBe(401);
});