# Sabin Guidelines

Sabin's adopted development workflow for iRoutine and other coding tasks.
This is a personal adaptation of the four supplied documents. Naming the workflow
for Sabin does not attribute the original authors' statements or examples to Sabin.

## The Problems

The supplied reference identifies three recurring problems: acting on unstated
assumptions, adding unnecessary complexity, and changing unrelated code without
understanding it. The guidelines below preserve its four principles and complete
example collection.

## The Solution

Four principles in one file that directly address these issues:

| Principle | Addresses |
|-----------|-----------|
| **Think Before Coding** | Wrong assumptions, hidden confusion, missing tradeoffs |
| **Simplicity First** | Overcomplication, bloated abstractions |
| **Surgical Changes** | Orthogonal edits, touching code you shouldn't |
| **Goal-Driven Execution** | Verifiable success criteria and focused regression tests |

## The Four Principles in Detail

### 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

LLMs often pick an interpretation silently and run with it. This principle forces explicit reasoning:

- **State assumptions explicitly** — If uncertain, ask rather than guess
- **Present multiple interpretations** — Don't pick silently when ambiguity exists
- **Push back when warranted** — If a simpler approach exists, say so
- **Stop when confused** — Name what's unclear and ask for clarification

### 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

Combat the tendency toward overengineering:

- No features beyond what was asked
- No abstractions for single-use code
- No "flexibility" or "configurability" that wasn't requested
- No error handling for impossible scenarios
- If 200 lines could be 50, rewrite it

**The test:** Would a senior engineer say this is overcomplicated? If yes, simplify.

### 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:

- Don't "improve" adjacent code, comments, or formatting
- Don't refactor things that aren't broken
- Match existing style, even if you'd do it differently
- If you notice unrelated dead code, mention it — don't delete it

When your changes create orphans:

- Remove imports/variables/functions that YOUR changes made unused
- Don't remove pre-existing dead code unless asked

**The test:** Every changed line should trace directly to the user's request.

### 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform imperative tasks into verifiable goals:

| Instead of... | Transform to... |
|--------------|-----------------|
| "Add validation" | "Write tests for invalid inputs, then make them pass" |
| "Fix the bug" | "Write a test that reproduces it, then make it pass" |
| "Refactor X" | "Ensure tests pass before and after" |

For multi-step tasks, state a brief plan:

```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let the LLM loop independently. Weak criteria ("make it work") require constant clarification.

## Use in iRoutine and Codex

This bundle contains all four adapted documents:

- [SKILL.md](SKILL.md): the reusable `sabin-guidelines` skill.
- [AGENTS.md](AGENTS.md): project development instructions.
- [EXAMPLES.md](EXAMPLES.md): the complete supplied examples with an applicability note.
- [README.md](README.md): this overview and adoption guide.

The iRoutine repository root `AGENTS.md` directs coding work to these instructions.
A complete copy of this bundle is installed at
`/Users/god/.codex/skills/sabin-guidelines` for personal skill discovery. It can be
requested by name as `$sabin-guidelines`; discovery in a new session depends on
that session's available skill catalog.

The repository bundle at
`/Users/god/Documents/ChatGPT/iRoutine/docs/sabin-guidelines` is the maintained
project copy. When deliberately updating it, keep the installed personal copy in
sync. A persistent memory update note records Sabin's preference and the locations
of the full documents. It does not replace the documents or imply that every line
is automatically loaded into every future chat.

The original downloaded files remain intact. Installation commands for another
coding tool, promotional links, and references to absent companion files were
replaced with these local instructions. No original quotation has been reassigned
to Sabin. All four principles and every supplied code example are retained.

## Applying the guidance

Use the current request to determine the work. A request for analysis or planning
does not authorize product implementation. Resolve ambiguities from existing
context first; ask when missing information materially changes the result.
Continue work that is already authorized without adding repetitive approval steps.

Examples are teaching material. Their sample commands, durations, benchmarks,
and reported test outcomes are not facts about iRoutine. Verify behavior with
appropriate real checks, and do not copy a test that fails to assert its claimed
invariant. Treat supplied business rules as requirements only when the user adopts
them for the current task.

## Key Insight

Express each requested change as an observable result, implement the smallest
complete change, and verify that result before reporting completion.

## How to Know It's Working

These guidelines are working if you see:

- **Fewer unnecessary changes in diffs** — Only requested changes appear
- **Fewer rewrites due to overcomplication** — Code is simple the first time
- **Clarifying questions come before implementation** — Not after mistakes
- **Clean, minimal PRs** — No drive-by refactoring or "improvements"

## Customization

These guidelines are designed to be merged with project-specific instructions. Add them to your existing `AGENTS.md` or create a new one.

For project-specific rules, add sections like:

```markdown
## Project-Specific Guidelines

- Use TypeScript strict mode
- Add meaningful tests for changed API behavior
- Follow the existing error-handling conventions in the project
```

## Tradeoff Note

These guidelines bias toward **caution over speed**. For trivial tasks (simple typo fixes, obvious one-liners), use judgment — not every change needs the full rigor.

The goal is reducing costly mistakes on non-trivial work, not slowing down simple tasks.

## License

MIT
