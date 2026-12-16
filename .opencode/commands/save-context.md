
---
description: Save current development session into persistent project memory
---

# Save Project Context

Update the project's root context.md with a detailed handover
of the current development session.

Use the conversation history AND inspect the actual project files.

Before writing:

1. Review the current conversation.
2. Identify completed tasks and unfinished tasks.
3. Review important technical decisions.
4. Inspect git status and relevant changes.
5. Verify important implementation details against actual code.
6. Identify errors, blockers and unresolved issues.

Write or update context.md using this structure:

# Project Context

## 1. Project Overview
- What this project does.
- Main technologies and frameworks.
- Current development stage.

## 2. Architecture
- Important directories.
- Main components and their responsibilities.
- Important services and dependencies.

## 3. Completed Work
- Features implemented.
- Bugs fixed.
- Important files modified.
- Tests performed and their results.

## 4. Current Work
- What was being implemented.
- Current implementation status.
- Exact point where work stopped.

## 5. Pending Tasks
- Remaining work.
- Prioritize tasks.
- Include dependencies between tasks.

## 6. Technical Decisions
- Important design decisions.
- Reasons behind decisions.
- Approaches tried and rejected.

## 7. Known Issues
- Bugs.
- Errors.
- Limitations.
- Failed approaches.

## 8. Important Files
- File paths and their purposes.
- Relevant functions and components.

## 9. Next Steps
Give the next session clear, actionable steps in order.

## 10. Instructions for Next Session
Explain what the next OpenCode session should read,
verify and do before making changes.

## 11. Last Updated
Include the current date and time.

IMPORTANT:

- Keep the document concise but sufficiently detailed.
- Do not invent completed work.
- Clearly distinguish verified facts from assumptions.
- Do not copy the entire conversation.
- Do not remove important historical decisions.
- Never save credentials or secrets.
- Update the existing context.md rather than creating another file.

After saving, report:
1. Where the file was saved.
2. What was captured.
3. What remains incomplete.
