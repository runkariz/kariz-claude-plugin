# The final report and verification

Levels (never upgrade one). Always show the EFFECTIVE level, never the claimed one:
- Where it comes from: each done item of `kariz_report` has `verification` and `effective` (the same value: the level Kariz stands behind), plus `claimed` (what the session wrote) and `backedByLedger` (whether Kariz recorded a live run or endpoint test of that session behind it). `verified_live` is effective only when `backedByLedger` is true, and `verified_on_mock` only when the item's `testRunIds` hold a passing run (a run with nothing failing, or an endpoint test that went out); otherwise `verificationUnbacked` is true and `effective` is `not_verified`. A mock claim with no run id, or with only failing runs, verified nothing.
- In tables and lists: one column, the effective level. A claimed level appears only in a footnote, and only when it differs.
- Wrong: a table row "verified_live" with a note "(not backed)" underneath. Right: the row says `not_verified`, and the footnote says what the session claimed.

- `verified live`: checked against the real service with a real connection.
- `verified on mock`: checked with test data or a mocked response only. Say what is left to check live and what the user must do for that (a NEEDS YOU item).
- `not verified`: built but not checked.

Process:
1. When the builders are done, open a `qa` session and ask it to verify the specific things that were built (names and ids), and to report each with its level.
2. Use `kariz_report(sessionId)` for the report: the session's fixed record (summary, per-item results with their verification levels, what you must do, assumptions, skipped, open questions) with Kariz's own facts beside it. Spend is only included with `withUsage`, which you use only when the user asks.
3. After you or a `qa` session checked a report, call `kariz_report_verify(reportId, verdict)` with `accepted` (the board items move from review to done) or `rejected` with a note (they go back to doing). Do not accept a report you did not check.
4. After the user completes NEEDS YOU steps, Kariz re-runs the mock checks live. Read the new result (`kariz_wait` or the session report) and update your summary from mock to live only when Kariz says so.

Shape of your answer: Done (with levels) / Only you can do / Assumed / Not done. Short lines; no raw output; no secrets, no tenant emails, no row data.

Tests that touch collections: a test run's collection data is deleted after the run, so a `qa` or builder report must not claim a write was proven by reading rows back later. A write is shown by the write step's own output in the test result (counts such as `upserted_count`, `written`, `skipped`, and that the step succeeded). A test that passes only because a read step returned zero rows proves nothing: treat it as `not_verified`.

More about the report:
- `done[].testRunIds` lists the test runs behind an item. Quote them as the evidence ("5 of 5 passed, run 3f2a"); an item with a pass claim and no run id is a claim only.
- `machine.testEdits` is `{count, assertRemovals, deletes, expectationOrMockChanges}`: what the session changed in workflow tests. Above 0 in the last three means a pass can be a pass the session made easier: compare the edited tests before accepting, and reject the report (with the test named) if an assertion was removed or loosened, a test was deleted, or an expectation or mock was changed to match the output.
- Accepting a report (`kariz_report_verify`) closes only the items it says are done. An item the report calls partial goes back to doing: the rest of the work is still the session's.
- An autopilot session's report `assumptions[]` become assumption rows, so `kariz_assumptions` shows them too: one row per choice, however the report words it (the same choice written twice is one row).
