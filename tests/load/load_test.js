import http from "k6/http";
import { check, sleep } from "k6";
import { Counter, Rate, Trend } from "k6/metrics";
import { htmlReport } from "https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js";
import { textSummary } from "https://jslib.k6.io/k6-summary/0.0.1/index.js";

// ─── Endpoints ────────────────────────────────────────────────────────────────

const AUTH    = "http://localhost:25000/api/auth";
const PROFILE = "http://localhost:25002";

// Unique per run — prevents 409 conflicts on re-runs
const RUN_ID  = Date.now();

// ─── Custom metrics ───────────────────────────────────────────────────────────

const signupErrors        = new Counter("signup_errors");
const loginErrors         = new Counter("login_errors");
const refreshErrors       = new Counter("refresh_errors");
const replicationLag      = new Trend("cdc_replication_lag_ms", true);  // true = in milliseconds
const replicationRate     = new Rate("cdc_replication_success_rate");

// ─── Load profile ─────────────────────────────────────────────────────────────

export const options = {
  stages: [
    { duration: "30s", target: 100  },  // ramp up
    { duration: "1m",  target: 500  },  // climb
    { duration: "1m",  target: 1000 },  // peak load
    { duration: "30s", target: 1000 },  // hold peak
    { duration: "30s", target: 0    },  // ramp down
  ],

  thresholds: {
    // 95% of requests must complete under 500ms, 99% under 1s
    http_req_duration:            ["p(95)<500", "p(99)<1000"],
    // Error rate must stay under 1%
    http_req_failed:              ["rate<0.01"],
    // CDC pipeline: 95% of profiles must appear within 10s of signup
    cdc_replication_lag_ms:       ["p(95)<10000"],
    // At least 90% of created users should get a profile
    cdc_replication_success_rate: ["rate>0.9"],
    // Hard caps on critical errors
    signup_errors:                ["count<50"],
    login_errors:                 ["count<50"],
  },
};

// ─── Test scenario ────────────────────────────────────────────────────────────

export default function () {
  // Unique email per VU + iteration — avoids 409 conflicts across VUs
  const email    = `load_${RUN_ID}_${__VU}_${__ITER}@test.com`;
  const password = "LoadTest123!";

  // 1. Signup
  const signupRes = http.post(
    `${AUTH}/signup`,
    JSON.stringify({ email, password }),
    { headers: { "Content-Type": "application/json" } }
  );

  const signupOk = check(signupRes, {
    "signup → 201":                    (r) => r.status === 201,
    "signup → access_token cookie":    (r) => r.cookies["access_token"]  !== undefined,
    "signup → refresh_token cookie":   (r) => r.cookies["refresh_token"] !== undefined,
  });

  if (!signupOk) {
    signupErrors.add(1);
    return;
  }

  // 2. Measure CDC replication lag
  //    Poll every 100ms (max 100 attempts = 10s window) for sub-second precision
  const signupAt = Date.now();
  let   profileFound = false;

  for (let i = 0; i < 100; i++) {
    sleep(0.1);
    const profileRes = http.get(`${PROFILE}/profile/${encodeURIComponent(email)}`);
    if (profileRes.status === 200) {
      replicationLag.add(Date.now() - signupAt);
      replicationRate.add(true);
      profileFound = true;
      break;
    }
  }

  if (!profileFound) {
    replicationRate.add(false);
  }

  // 3. Login
  const loginRes = http.post(
    `${AUTH}/login`,
    JSON.stringify({ email, password }),
    { headers: { "Content-Type": "application/json" } }
  );

  const loginOk = check(loginRes, {
    "login → 200":                   (r) => r.status === 200,
    "login → access_token cookie":   (r) => r.cookies["access_token"]  !== undefined,
    "login → refresh_token cookie":  (r) => r.cookies["refresh_token"] !== undefined,
  });

  if (!loginOk) {
    loginErrors.add(1);
    return;
  }

  const refreshTokenAfterLogin = loginRes.cookies["refresh_token"]?.[0]?.value;

  // 4. Refresh token
  const refreshRes = http.post(`${AUTH}/refresh`, null, {
    headers: { Cookie: `refresh_token=${refreshTokenAfterLogin}` },
  });

  const refreshOk = check(refreshRes, {
    "refresh → 200": (r) => r.status === 200,
  });

  if (!refreshOk) {
    refreshErrors.add(1);
  }

  const refreshTokenAfterRotation =
    refreshRes.cookies["refresh_token"]?.[0]?.value ?? refreshTokenAfterLogin;

  // 5. Logout
  const logoutRes = http.post(`${AUTH}/logout`, null, {
    headers: { Cookie: `refresh_token=${refreshTokenAfterRotation}` },
  });

  check(logoutRes, {
    "logout → 200": (r) => r.status === 200,
  });

  sleep(1);
}

// ─── Reports ──────────────────────────────────────────────────────────────────

export function handleSummary(data) {
  return {
    "tests/load/report.html": htmlReport(data),
    "tests/load/report.json": JSON.stringify(data, null, 2),
    stdout: textSummary(data, { indent: "  ", enableColors: true }),
  };
}
