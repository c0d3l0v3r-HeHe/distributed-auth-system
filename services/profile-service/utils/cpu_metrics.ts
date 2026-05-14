import client from "prom-client";
import responseTime from "response-time";

client.collectDefaultMetrics({
  prefix: "jp_backend_",
});

export const cpuUsageGauge = new client.Gauge({
  name: "jp_backend_cpu_usage_percent",
  help: "CPU usage percentage",
});

export const memoryUsageGauge = new client.Gauge({
  name: "jp_backend_memory_usage_bytes",
  help: "Resident memory usage in bytes",
});

export const heapUsageGauge = new client.Gauge({
  name: "jp_backend_heap_usage_bytes",
  help: "Heap used in bytes",
});

export const eventLoopLagGauge = new client.Gauge({
  name: "jp_backend_event_loop_lag_ms",
  help: "Event loop lag in milliseconds",
});

export const uptimeGauge = new client.Gauge({
  name: "jp_backend_uptime_seconds",
  help: "Process uptime in seconds",
});

export const httpRequestDuration = new client.Histogram({
  name: "jp_backend_http_request_duration_ms",
  help: "HTTP request duration in ms",
  labelNames: ["method", "route", "status_code"],
  buckets: [50, 100, 200, 300, 500, 1000, 2000],
});

export const httpRequestsTotal = new client.Counter({
  name: "jp_backend_http_requests_total",
  help: "Total HTTP requests",
  labelNames: ["method", "route", "status_code"],
});

let lastCpuUsage = process.cpuUsage();
let lastTime = process.hrtime();

export function startMetricsCollection() {
  setInterval(() => {
    // CPU
    const currentCpu = process.cpuUsage(lastCpuUsage);
    const currentTime = process.hrtime(lastTime);

    const elapsedMicros =
      currentTime[0] * 1_000_000 + currentTime[1] / 1000;

    const totalCpuMicros = currentCpu.user + currentCpu.system;

    const cpuPercent =
      (totalCpuMicros / elapsedMicros) * 100;

    cpuUsageGauge.set(cpuPercent);

    lastCpuUsage = process.cpuUsage();
    lastTime = process.hrtime();

    // Memory
    const memory = process.memoryUsage();

    memoryUsageGauge.set(memory.rss);
    heapUsageGauge.set(memory.heapUsed);

    // Event Loop Lag
    const start = process.hrtime();

    setImmediate(() => {
      const delta = process.hrtime(start);

      const lag =
        delta[0] * 1000 + delta[1] / 1e6;

      eventLoopLagGauge.set(lag);
    });

    // Uptime
    uptimeGauge.set(process.uptime());
  }, 5000);
}

export const register = client.register;