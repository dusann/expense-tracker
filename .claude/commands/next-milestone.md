Implement the next milestone of the Expense Tracker.

Milestone to work on: $ARGUMENTS (if empty, use the first milestone in docs/PLAN.md that still has unchecked tasks).

1. Read CLAUDE.md, the milestone in docs/PLAN.md, and every requirement it references in docs/REQUIREMENTS.md. For UI tasks also read docs/DESIGN.md and look at the matching images in design/screenshots/.
2. Before writing code, give me a short plan: the tasks, files you will create or change, and anything unclear. Ask about anything ambiguous instead of guessing.
3. Implement task by task. Write unit tests first for pure logic (money, dates, aggregates, recurring generation, workbook builder).
4. After each task run `npx tsc --noEmit`, `npm run lint` and `npm test`. Fix failures before moving on.
5. Tick the finished tasks in docs/PLAN.md.
6. Finish with a summary: what was built, how to try it on the phone, and anything left open.
