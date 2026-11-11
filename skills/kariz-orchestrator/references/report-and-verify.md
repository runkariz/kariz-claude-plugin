# The final report and verification

Levels (never upgrade one):
- `verified live`: checked against the real service with a real connection.
- `verified on mock`: checked with test data or a mocked response only. Say what is left to check live and what the user must do for that (a NEEDS YOU item).
- `not verified`: built but not checked.

Process:
1. When the builders are done, open a `qa` session and ask it to verify the specific things that were built (names and ids), and to report each with its level.
2. Where `kariz_report(sessionId)` exists in your tool list, use it for the report (it is the session's own record); otherwise use the last reply and `kariz_assumptions`.
3. After the user completes NEEDS YOU steps, Kariz re-runs the mock checks live. Read the new result (`kariz_wait` or the session report) and update your summary from mock to live only when Kariz says so.

Shape of your answer: Done (with levels) / Only you can do / Assumed / Not done. Short lines; no raw output; no secrets, no tenant emails, no row data.
