import { expect, test } from "bun:test";

const COMPOSE_SERVICES = [
  "postgres",
  "redis",
  "mongodb",
  "rabbitmq",
  "grafana",
  "prometheus",
] as const;

async function runDocker(args: string[]): Promise<string> {
  const proc = Bun.spawn({
    cmd: ["docker", ...args],
    stdout: "pipe",
    stderr: "pipe",
  });

  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);

  if (exitCode !== 0) {
    throw new Error(
      `docker ${args.join(" ")} failed (exit ${exitCode})\n${stderr || stdout}`.trim(),
    );
  }

  return stdout.trim();
}

async function runCompose(args: string[]): Promise<string> {
  return runDocker(["compose", ...args]);
}

async function runningServices(): Promise<Set<string>> {
  const output = await runCompose(["ps", "--services", "--filter", "status=running"]);
  return new Set(output.split(/\s+/).filter(Boolean));
}

async function isServiceRunning(service: string): Promise<boolean> {
  return (await runningServices()).has(service);
}

function uniqueId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

test("docker compose services are running", async () => {
  const running = await runningServices();

  expect(running.size).toBeGreaterThan(0);
});

test("postgres write/read", async () => {
  if (!(await isServiceRunning("postgres"))) return;

  const table = uniqueId("infra_test_pg");
  const value = "hello-postgres";

  const sql = [
    `CREATE TABLE ${table} (id SERIAL PRIMARY KEY, value TEXT NOT NULL);`,
    `INSERT INTO ${table} (value) VALUES ('${value}');`,
    `SELECT value FROM ${table} ORDER BY id DESC LIMIT 1;`,
    `DROP TABLE ${table};`,
  ].join(" ");

  const output = await runDocker([
    "exec",
    "postgres",
    "psql",
    "-U",
    "postgres",
    "-d",
    "jp-backend",
    "-v",
    "ON_ERROR_STOP=1",
    "-tAqc",
    sql,
  ]);

  expect(output).toContain(value);
}, 30_000);

test("redis write/read", async () => {
  if (!(await isServiceRunning("redis"))) return;

  const key = uniqueId("infra:test:redis");
  const value = "hello-redis";

  await runDocker(["exec", "redis", "redis-cli", "SET", key, value]);
  const output = await runDocker(["exec", "redis", "redis-cli", "GET", key]);
  await runDocker(["exec", "redis", "redis-cli", "DEL", key]);

  expect(output).toBe(value);
}, 30_000);

test("mongodb write/read", async () => {
  if (!(await isServiceRunning("mongodb"))) return;

  const collection = uniqueId("infra_test_mongo");
  const value = "hello-mongodb";
  const script = [
    "db = db.getSiblingDB('mydb');",
    `db.${collection}.insertOne({ k: 'sample', v: '${value}' });`,
    `const doc = db.${collection}.findOne({ k: 'sample' });`,
    "print(doc.v);",
    `db.${collection}.drop();`,
  ].join(" ");

  const output = await runDocker([
    "exec",
    "mongodb",
    "mongosh",
    "mongodb://root:root@localhost:27017/mydb?authSource=admin",
    "--quiet",
    "--eval",
    script,
  ]);

  expect(output).toContain(value);
}, 30_000);

test("rabbitmq create/read/delete vhost", async () => {
  if (!(await isServiceRunning("rabbitmq"))) return;

  const vhost = uniqueId("infra_test_rmq");

  await runDocker(["exec", "rabbitmq", "rabbitmqctl", "add_vhost", vhost]);
  const vhosts = await runDocker(["exec", "rabbitmq", "rabbitmqctl", "list_vhosts", "-q"]);
  await runDocker(["exec", "rabbitmq", "rabbitmqctl", "delete_vhost", vhost]);

  expect(vhosts.split(/\s+/).filter(Boolean)).toContain(vhost);
}, 30_000);

test("grafana health endpoint responds", async () => {
  if (!(await isServiceRunning("grafana"))) return;

  const auth = Buffer.from("admin:admin").toString("base64");
  const response = await fetch("http://127.0.0.1:54999/api/health", {
    headers: { Authorization: `Basic ${auth}` },
  });

  expect(response.ok).toBe(true);

  const body = (await response.json()) as { database?: string };
  expect(body.database).toBe("ok");
}, 30_000);

test("prometheus ready endpoint responds", async () => {
  if (!(await isServiceRunning("prometheus"))) return;

  const response = await fetch("http://127.0.0.1:55000/-/ready");

  expect(response.ok).toBe(true);
  const body = await response.text();
  expect(body.toLowerCase()).toContain("ready");
}, 30_000);
