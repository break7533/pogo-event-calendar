# Probe fixtures

Cleaned copies of the schema probe runs (spec §16), used by tests. Originals stay untouched in `../source/`.

| File | Origin | Changes |
|---|---|---|
| `probe-v3-2026-12-06.json` | `source/probe-v3-2026-12-06.json` | Removed the 18 obsolete `change` fields (now derived at build); added `"promptVersion": "probe-v3"` (the v3 prompt predates the field). Content unchanged. |

Still to do in F5: v1 (RTF → JSON) and v2.
