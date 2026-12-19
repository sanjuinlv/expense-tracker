// Starts `next dev` and opens the app in the default browser once the server is ready.
// Extra CLI args are forwarded to `next dev` (e.g. `npm run dev -- -p 4000`).
// Set NO_OPEN=1 to skip opening the browser.
import { spawn } from "node:child_process";

const args = process.argv.slice(2);

const portFlag = args.findIndex((a) => a === "-p" || a === "--port");
const port =
  (portFlag !== -1 && args[portFlag + 1]) || process.env.PORT || "3000";
const url = `http://localhost:${port}`;

const next = spawn("next", ["dev", ...args], {
  stdio: "inherit",
  shell: process.platform === "win32",
});

for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => next.kill(sig));
}
next.on("exit", (code) => process.exit(code ?? 0));

function openBrowser(target) {
  const [cmd, cmdArgs] =
    process.platform === "darwin"
      ? ["open", [target]]
      : process.platform === "win32"
        ? ["cmd", ["/c", "start", "", target]]
        : ["xdg-open", [target]];
  spawn(cmd, cmdArgs, { stdio: "ignore", detached: true })
    .on("error", () => console.log(`Open ${target} in your browser.`))
    .unref();
}

async function waitAndOpen() {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (next.exitCode !== null) return;
    try {
      await fetch(url, { method: "HEAD" });
      openBrowser(url);
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
}

if (!process.env.NO_OPEN) waitAndOpen();
