import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Inside a dockerpi container, the host executable is mounted on PATH under this name.
const COMMAND = "manage-ai-team";
// A container request waits up to spawn.request_timeout (60 s by default) for the host monitor.
const TIMEOUT_MS = 120_000;
const USAGE = "Usage: /refine-spawn [worktree] [branch] [base]";
// Mirrors manage-ai-team's rule for worktree and agent names.
const NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,99}$/;

function latestPrompt(branch: any[]): { prompt?: string; error?: string } {
  const entry = [...branch]
    .reverse()
    .find((e) => e.type === "message" && e.message.role === "assistant");
  if (!entry) return { error: "No agent messages found in this session." };
  const content = entry.message.content;
  const text =
    typeof content === "string" ? content : content.map((part: any) => part.text || "").join("\n");
  const match = text.match(/<prompt>([\s\S]*?)<\/prompt>/i);
  if (!match) return { error: "No <prompt>...</prompt> tags found in the latest message." };
  const prompt = match[1].trim();
  if (!prompt) return { error: "The extracted <prompt> block was empty." };
  return { prompt };
}

export default function (pi: ExtensionAPI) {
  pi.registerCommand("refine-spawn", {
    description:
      "Extracts the prompt inside <prompt> tags and spawns it in a new worktree and window, keeping this session",
    handler: async (args, ctx) => {
      const { prompt, error } = latestPrompt(ctx.sessionManager.getBranch());
      if (!prompt) {
        ctx.ui.notify(`Error: ${error}`, "error");
        return;
      }

      const words = args.trim().split(/\s+/).filter(Boolean);
      if (words.length > 3) {
        ctx.ui.notify(USAGE, "error");
        return;
      }
      let [worktree, branch, base] = words;
      if (!worktree && ctx.hasUI) worktree = (await ctx.ui.input("Worktree name", "feature-x"))?.trim();
      if (!worktree) {
        ctx.ui.notify(USAGE, "error");
        return;
      }
      if (!NAME.test(worktree)) {
        ctx.ui.notify(
          `Error: worktree name "${worktree}" must use letters, digits, '.', '_' or '-'.`,
          "error",
        );
        return;
      }
      if (!branch && ctx.hasUI) branch = (await ctx.ui.input("Branch name", worktree))?.trim();
      branch ||= worktree;

      // spawn reads the file and copies it into the worktree as PROMPT.md, so a private
      // temporary file keeps the current checkout clean.
      const directory = await mkdtemp(join(tmpdir(), "refine-spawn-"));
      const promptFile = join(directory, "prompt.md");
      try {
        await writeFile(promptFile, `${prompt}\n`, { mode: 0o600 });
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
      } finally {
        await rm(directory, { recursive: true, force: true });
      }
    },
  });
}
