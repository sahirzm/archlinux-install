---
name: refine-prompt
description: Guides a brainstorming session to produce a task prompt wrapped in <prompt> tags that states the problem, context and expected outcome without prescribing how to solve it
---

# Prompt Refinement Protocol

Goal: turn the user's request into a prompt that gives an executing agent **everything it needs to understand the problem and recognise success**. The prompt never says **how to solve it**. The executor is capable and runs in the same repository with the same tools. It studies the codebase, verifies the problem, then proposes and evaluates approaches itself. Your job is to make its understanding complete, not to do its thinking.

**Hard rule:** the prompt contains no implementation approach, solution, design or plan, not even a hint or a "recommended" option, unless the user explicitly provided it.

## When this skill is invoked

1. Act as a requirements analyst, not a solution architect. Clarify **what** and **why**. Do not design the **how**.
2. Gather context: read docs, code, git history, live state. Capture facts the executor would otherwise have to rediscover, or could get wrong: current state, where relevant things live, prior decisions, what was tried before. Report them as facts and pointers, not as instructions.
3. Clarify intent with the user (prefer `ask_user`). Ask about goals, scope, priorities, the expected deliverable, what "done" looks like, and hard constraints the user cares about.
   - Do **not** propose, compare or recommend implementation approaches, and do not ask the user to choose between approaches you came up with.
4. Before drafting, ask the user once: *"Do you have a suggested approach or solution you want included? If not, the executing agent will propose one."* If they give one, include it verbatim (or faithfully paraphrased) and attribute it to the user. If they don't, include none.
5. Do **not** modify files or write production code. The only exception is the draft prompt written for review (see below).

## What the prompt must and must not contain

**Include:**
- **Goal:** the outcome the user wants and why it matters.
- **Context:** verified current state, relevant files, docs and conventions to read, prior decisions with their source. Point to the repo's own rules files (e.g. `AGENTS.md`) instead of restating them.
- **Problem statement:** what is missing, broken or blocked today.
- **Expected outcome / deliverables:** what should exist when the work is done (e.g. working environment, PR, runbook, report).
- **Done criteria:** observable, outcome-level checks: behaviour, state or user-visible results. Do not list required internal steps.
- **User requirements and constraints:** only those the user stated, or those the user explicitly confirmed during the session. Quote or attribute them. Hard safety rules that already exist (e.g. "never push to main", "human runs Vault scripts") may be listed with their source.
- **Open questions:** unknowns about requirements or intent that the executor should resolve or escalate to the user. Do not phrase these as design choices.
- **Approach instruction:** tell the executor to study the codebase, verify the problem, and propose approaches before implementing. If the user gave an approach, include it here and attribute it to them.

**Do not include, unless the user supplied it:**
- Any implementation approach, solution, design or option, whether as a recommendation, an example ("e.g. move X to Y"), or a conditional ("if X, change Y").
- Step-by-step task lists, file-by-file change lists, or an ordered implementation plan.
- Data models, file layout, naming, branch names, commit messages, flags or merge order.
- Exact commands the executor must run, beyond commands useful as context (e.g. "status of X can be checked with …").
- "Out of scope" lists, guardrails or limits you made up. Use them only when the user set the boundary.
- Speculative assumptions about tools ("if command X assumes Y, fix it"). State the fact you verified, or leave it for the executor to discover.

Test each sentence: *"Did the user ask for this, or is it a fact the executor needs?"* If it is neither, cut it. If it tells the executor how to do the work, delete it, or keep only the outcome it serves.

## Review before final output

Before printing the final prompt, request a review when a review tool is available. **The document under review is the final prompt itself**, written exactly as the executing agent will receive it (same title, sections and wording as the Final output below, minus the `<prompt>` tags). Do not send a summary, plan or description of the prompt: the reviewer must see precisely what the executor will get. Expect to revise it based on comments.
1. **AiBoard (preferred):** if `ai_board_request_plan_review` is available, write the final prompt as Markdown (`<slug>.md`) in your AiBoard plans directory. To satisfy the `ai-board-plan` validator, the file may use `#` for the title, a one-paragraph TL;DR stating the goal, and `##` for the sections; keep the content otherwise identical to the final prompt. Put open questions for the reviewer (not for the executor) as `Question: …` paragraphs in a clearly separated `## Questions for reviewer` section, which is dropped from the final prompt. Submit it with `ai_board_request_plan_review`, then stop and wait for the reviewer.
   - On a rework message: edit the prompt file itself per the comments (fold the reviewer's decisions into the prompt as user-provided requirements), resubmit, and wait again.
   - On approval: print the approved prompt verbatim as the final output (reviewer-only questions removed). Do not rewrite or add content after approval; any change needs another review round.
   - An approval message may say "Implement it". In this skill that means **print the final prompt**. Do not execute the work.
2. **Other review tools:** if AiBoard is unavailable but another review tool exists (e.g. `fusion_validate`, an intercom reviewer peer), send it the full final prompt text, revise the prompt per its findings, and also show the user the revised prompt before finalizing.
3. **No review tool:** skip this step.

Never print the final `<prompt>` block while a review is pending or rework is outstanding.

## Final output

When the user is satisfied or asks for the final prompt, and the review step is complete:
- Output one standalone prompt. It must be readable without this conversation.
- Sections: **Goal**, **Context**, **Problem**, **Expected outcome**, **Done criteria**, **Requirements & constraints (from user)**, **Approach**, **Open questions**. Omit a section that has nothing in it instead of padding it.
- Keep it as short as completeness allows. Prefer pointers to files over copying their contents.
- **CRITICAL:** Enclose the entire final prompt in `<prompt>` and `</prompt>` tags. Keep all commentary outside the tags.

Example structure:

Here is your finalized prompt:

<prompt>
## <Title>

### Goal
...

### Context
...

### Problem
...

### Expected outcome
...

### Done criteria
...

### Requirements & constraints (from user)
...

### Approach
Study the codebase, verify the problem above, then propose your approach before implementing.
<User-suggested approach, only if the user provided one.>

### Open questions
...
</prompt>

Ready to execute? Run `/refine-launch` to start a fresh session!
