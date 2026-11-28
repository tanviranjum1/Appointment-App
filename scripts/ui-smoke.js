const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const net = require("node:net");
const { spawn, spawnSync } = require("node:child_process");

const credentialsPath = process.env.TEST_CREDENTIALS_FILE || path.join(
  process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local"),
  "ts-appointment",
  "manual-test-credentials.json"
);
const credentials = JSON.parse(fs.readFileSync(credentialsPath, "utf8"));
const edgePath = process.env.EDGE_PATH || "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const API = process.env.LOCAL_API_URL || "http://127.0.0.1:9291";
const WEB = process.env.LOCAL_WEB_URL || "http://localhost:3000";

async function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function main() {
  if (!fs.existsSync(edgePath)) throw new Error(`Edge not found at ${edgePath}`);
  const account = credentials.accounts.student1;
  const loginResponse = await fetch(`${API}/api/users/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: account.email, password: account.password }),
  });
  if (!loginResponse.ok) throw new Error(`Student login failed with HTTP ${loginResponse.status}`);
  const userInfo = await loginResponse.json();

  const port = await freePort();
  const profile = await fs.promises.mkdtemp(path.join(os.tmpdir(), "ts-appointment-edge-smoke-"));
  const edge = spawn(edgePath, [
    "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
    "--disable-background-networking", `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`, "about:blank",
  ], { stdio: "ignore" });

  let socket;
  let closeBrowser;
  try {
    let debugInfo;
    for (let attempt = 0; attempt < 50; attempt += 1) {
      try {
        const response = await fetch(`http://127.0.0.1:${port}/json/version`);
        if (response.ok) { debugInfo = await response.json(); break; }
      } catch {}
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    if (!debugInfo) throw new Error("Edge DevTools did not start");

    socket = new WebSocket(debugInfo.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket.addEventListener("open", resolve, { once: true });
      socket.addEventListener("error", reject, { once: true });
    });

    let nextId = 0;
    const pending = new Map();
    socket.addEventListener("message", (event) => {
      const message = JSON.parse(event.data);
      if (message.id && pending.has(message.id)) {
        const { resolve, reject } = pending.get(message.id);
        pending.delete(message.id);
        if (message.error) reject(new Error(message.error.message));
        else resolve(message.result);
      }
    });
    const call = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
      const id = ++nextId;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
    closeBrowser = () => call("Browser.close");

    const { targetId } = await call("Target.createTarget", { url: `${WEB}/login` });
    const { sessionId } = await call("Target.attachToTarget", { targetId, flatten: true });
    await call("Runtime.enable", {}, sessionId);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await call("Runtime.evaluate", {
      expression: `localStorage.setItem('userInfo', ${JSON.stringify(JSON.stringify(userInfo))}); location.href = ${JSON.stringify(`${WEB}/student/appointments`)};`,
      awaitPromise: true,
    }, sessionId);

    let visible = false;
    for (let attempt = 0; attempt < 60; attempt += 1) {
      const result = await call("Runtime.evaluate", {
        expression: "document.body && document.body.innerText",
        returnByValue: true,
      }, sessionId);
      const text = result.result?.value || "";
      if (text.includes("My Appointment History") && text.includes("Review linked lists and trees") && text.includes("Prepare for the algorithms exam")) {
        visible = true;
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    if (!visible) throw new Error("Seeded appointment data did not render in the student UI");
    console.log("PASS Edge rendered the seeded student appointment history and sample rows.");
  } finally {
    try { await closeBrowser?.(); } catch {}
    try { socket?.close(); } catch {}
    if (edge.pid && process.platform === "win32") {
      spawnSync("taskkill", ["/PID", String(edge.pid), "/T", "/F"], { stdio: "ignore" });
    } else if (edge.pid) {
      edge.kill();
    }
    const tempRoot = path.resolve(os.tmpdir());
    const profilePath = path.resolve(profile);
    if (profilePath.startsWith(`${tempRoot}${path.sep}`) && path.basename(profilePath).startsWith("ts-appointment-edge-smoke-")) {
      let removed = false;
      for (let attempt = 0; attempt < 10 && !removed; attempt += 1) {
        try {
          await fs.promises.rm(profilePath, { recursive: true, force: true });
          removed = true;
        } catch (error) {
          if (attempt === 9) console.warn(`Temporary Edge profile cleanup deferred (${error.code}); it is outside the project.`);
          else await new Promise((resolve) => setTimeout(resolve, 300));
        }
      }
    }
  }
}

main().catch((error) => {
  console.error(`FAIL local UI smoke test: ${error.message}`);
  process.exitCode = 1;
});

