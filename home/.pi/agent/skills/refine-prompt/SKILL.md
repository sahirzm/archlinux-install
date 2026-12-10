---
name: refine-prompt
description: Guides a brainstorming session to produce a complete task prompt wrapped in <prompt> tags
---

# Prompt Refinement & Brainstorming Protocol

When this skill is invoked:
1. Act as a principal software architect and prompt engineering expert.
2. Engage in a deep-dive brainstorming session to explore requirements, edge cases, system boundaries, and test criteria.
3. Do **NOT** execute any file modifications or write production code during this session—focus purely on architecture, context gathering, and specification. The only exception is writing the draft prompt for review (see below).

### Review Before Final Output
Before printing the final prompt to the console, request a review of the draft when a review tool is available:
1. **AiBoard (preferred):** if `ai_board_request_plan_review` is available, write the draft prompt as Markdown (`<slug>.md`) in your AiBoard plans directory (follow the `ai-board-plan` skill for format: `#` title, first paragraph TL;DR, `##` sections, `Question: …` paragraphs for open points). Submit it with `ai_board_request_plan_review`, then stop and wait for the reviewer.
   - On a rework message: revise the draft per the comments, resubmit, and wait again.
   - On approval: proceed to the final output below, incorporating the reviewer's decisions.
2. **Other review tools:** if AiBoard is unavailable but another review tool exists (e.g. `fusion_validate`, an intercom reviewer peer), use it on the draft and address its findings before finalizing.
3. **No review tool:** skip this step and produce the final output directly.

Never print the final `<prompt>` block while a review is pending or rework is outstanding.

### Final Output Requirements
When the user indicates they are satisfied or asks for the final prompt, and the review step above is complete (approved or no review tool available):
- Output a single, standalone prompt payload.
- Ensure it includes: **Title/Context**, **Problem Statement**, **Detailed Tasks**, **Acceptance Criteria**, and **Verification Commands**.
- **CRITICAL:** You MUST enclose the entire final prompt strictly inside `<prompt>` and `</prompt>` tags. 
- Any conversational questions or commentary MUST remain OUTSIDE the `<prompt>` tags.

Example structure:
Here is your finalized prompt:

<prompt>
## Refined prompt

### Context
...

### Tasks
...

### Acceptance Criteria
...
</prompt>

Ready to execute? Run `/refine-launch` to start a fresh session!