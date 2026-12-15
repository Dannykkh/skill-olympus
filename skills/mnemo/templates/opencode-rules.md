# Olympus on OpenCode

- Use the user's language. Prefer the project's own instructions and code map. For a named skill, load its exact name with the skill tool. Resolve internal modules from project skills, then ~/.claude/skills, then the exact source path in ~/.claude/SKILLS-CATALOG.md. Read only the needed reference.
- For independent tasks use OpenCode's native task tool when available and allowed. Use explore for read-only work and general for a scoped implementation. Keep the shared plan and final verification in the parent. If delegation is unavailable, work sequentially and report unrun checks.
- The OpenCode Mnemo plugin saves completed top-level turns under conversations/YYYY-MM-DD-opencode.md. For recall, start at MEMORY.md and follow evidence before searching conversation tags. Respect read-only requests. Use the shared mnemo skill for memory and handoffs. Do not run Claude hook installers from OpenCode.
- Keep private content out of records. Finish ordinary replies with a #tags: line of 3–7 search terms. Omit it for exact-format requests.
