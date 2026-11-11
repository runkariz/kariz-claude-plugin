# The wait loop

```
r = kariz_ask(sessionId, "<message>")          # returns turnId, sinceSeq
seq = r.sinceSeq
repeat:
  w = kariz_wait(sessionId, sinceSeq=seq)      # up to ~25 s, returns at the first news
  seq = w.nextSeq
  say at most one line from w.events (the last one)
  if w.state in [idle, failed, cancelled, stopped, awaiting_cards, awaiting_question]: break
  if w.stuck: tell the user, offer kariz_cancel
```

Rules:
- `kariz_wait` already waits; do not add your own sleeps and do not call it faster than it returns.
- An answer with no events and `heartbeat: true` is normal.
- A short line is a tool name, an outcome or a count ("saved endpoint", "check passed 5/5"). If you see more than that, do not repeat it.
- `reply` is the helper's answer when its turn ended. Summarise it; do not paste it whole if it is long.
- If `kariz_wait` returns an error (network, expired key), say so once and stop; do not retry in a loop.
- After about 40 waits in a row without a state change, stop and ask the user whether to keep waiting.
