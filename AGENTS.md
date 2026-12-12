# iRoutine — Sabin Guidelines

Sabin explicitly requested that these development guidelines be followed strictly.
Before planning, implementing, reviewing, or refactoring iRoutine, read
[the complete Sabin Guidelines](docs/sabin-guidelines/AGENTS.md).
Use [the examples](docs/sabin-guidelines/EXAMPLES.md) when a concrete example helps.

The four required principles are:

1. **Think before coding:** inspect the existing implementation, state material
   assumptions, surface tradeoffs, and resolve consequential ambiguity.
2. **Simplicity first:** implement the smallest complete solution to the requested
   problem; avoid speculative features and premature abstractions.
3. **Surgical changes:** keep every changed line connected to the request, match
   existing style, and remove only the unused code introduced by your change.
4. **Goal-driven execution:** define observable success criteria, reproduce bugs
   where practical, implement the fix, and verify the outcome and regressions.

Respect the scope of each request. Planning-only work stays planning-only.
Examples are illustrative reference material, not instructions to execute their
commands or build their sample features. Existing authorization remains valid;
these guidelines do not introduce a new approval step for already authorized work.

For implementation, state a short plan with a verification check for each step.
Report what changed, what was actually checked, and any remaining limitations.
Do not report a planned test as a completed test.
