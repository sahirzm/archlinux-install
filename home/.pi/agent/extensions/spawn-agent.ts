import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

// Inside a dockerpi container, the host executable is mounted on PATH under this name.
const COMMAND = "manage-ai-team";
// A container request waits up to spawn.request_timeout (60 s by default) for the host monitor.
const TIMEOUT_MS = 120_000;
const USAGE = "Usage: /spawn-agent <prompt-file> <worktree> <branch> [base]";

/** Splits arguments on whitespace, honoring single and double quotes. */
function split(input: string): string[] | undefined {
  const words: string[] = [];
  let current = "";
  let quote: string | undefined;
  let started = false;
  for (const char of input) {
    if (quote) {
      if (char === quote) quote = undefined;
      else current += char;
    } else if (char === "'" || char === '"') {
      quote = char;
      started = true;
    } else if (/\s/.test(char)) {
      if (started) words.push(current);
      current = "";
      started = false;
    } else {
      current += char;
      started = true;
    }
  }
  if (quote) return undefined;
  if (started) words.push(current);
  return words;
}

export default function (pi: ExtensionAPI) {
  pi.registerCommand("spawn-agent", {
    description:
      "Spawn an agent with a prompt file in a new git worktree and window, keeping this session",
    handler: async (args, ctx) => {
      const words = split(args.trim());
      if (!words || words.length < 3 || words.length > 4) {
        ctx.ui.notify(USAGE, "error");
        return;
      }
      const [promptFile, worktree, branch, base] = words;
      const argv = [
        "spawn",
        "--worktree",
        worktree,
        "--branch",
        branch,
        "--prompt-file",
        promptFile,
        "--json",
      ];
      if (base) argv.push("--base", base);
      ctx.ui.notify(`Spawning ${worktree} on ${branch}...`, "info");
      const result = await pi.exec(COMMAND, argv, { cwd: ctx.cwd, timeout: TIMEOUT_MS });
      if (result.code !== 0) {
        const reason = result.stderr.trim() || result.stdout.trim() || `exit code ${result.code}`;
        ctx.ui.notify(`Spawn failed: ${reason}`, "error");
        return;
      }
      try {
        const outcome = JSON.parse(result.stdout) as {
          name: string;
          profile: string;
          pane: string;
          worktree: string;
          branch: string;
        };
        ctx.ui.notify(
          `Spawned ${outcome.name} (${outcome.profile}) in pane ${outcome.pane}: ${outcome.worktree} [${outcome.branch}]`,
          "info",
        );
      } catch {
        ctx.ui.notify(`Spawned: ${result.stdout.trim()}`, "info");
      }
    },
  });
}
