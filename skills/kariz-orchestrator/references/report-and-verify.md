# The final report and verification

Levels (never upgrade one):
- `verified live`: checked against the real service with a real connection.
- `verified on mock`: checked with test data or a mocked response only. Say what is left to check live and what the user must do for that (a NEEDS YOU item).
- `not verified`: built but not checked.

Process:
1. When the builders are done, open a `qa` session and ask it to verify the specific things that were built (names and ids), and to report each with its level.
2. Use `kariz_report(sessionId)` for the report: the session's fixed record (summary, per-item results with their verification levels, what you must do, assumptions, skipped, open questions) with Kariz's own facts beside it. Spend is only included with `withUsage`, which you use only when the user asks.
3. After you or a `qa` session checked a report, call `kariz_report_verify(reportId, verdict)` with `accepted` (the board items move from review to done) or `rejected` with a note (they go back to doing). Do not accept a report you did not check.
4. After the user completes NEEDS YOU steps, Kariz re-runs the mock checks live. Read the new result (`kariz_wait` or the session report) and update your summary from mock to live only when Kariz says so.

Shape of your answer: Done (with levels) / Only you can do / Assumed / Not done. Short lines; no raw output; no secrets, no tenant emails, no row data.
