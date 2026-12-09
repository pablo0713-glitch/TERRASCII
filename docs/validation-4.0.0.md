# Release verification — 4.0.0

December 9, 2026. Node 24, Python 3.12, headless system Chromium on Linux.

- `node scripts/check.mjs --browser`: passed; 49 model/codec tests, 12 browser
  suites, source and portable builds, desktop and mobile cases.
- `node scripts/check.mjs`: repeated final syntax/model/build checks; passed.
- Browser checks reported no JavaScript page errors.
- Portable editor works over localhost with external requests blocked.
- Independent HTML exports decode embedded per-symbol font assets.
- Complete multilingual example project validates and loads successfully.
- Desktop visual review checked shaped Arabic/Indic labels, emoji trees, block
  shading, rectangular connected routes and editor controls.

The performance suite used 4,096 rich placements, 1,000 palette entries, and 32
labels; the serialized project was 1,046,666 bytes. Observed timings in the full
release run:

| Build | Palette | Render | Save + validate | Load + render |
|---|---:|---:|---:|---:|
| / | 22 ms | 320 ms | 146 ms | 729 ms |
| /dist/TERRASCII.html | 20 ms | 358 ms | 94 ms | 717 ms |

These timings measure this workload and environment only. Earlier runs ranged
from about 0.7–1.1 seconds for loading. Full-project history and DOM rendering still
have costs on larger projects; no claim is made about maximum-size performance.

`python3 scripts/release.py` rebuilds the portable editor, verifies ZIP integrity
and every entry against its SHA-256 manifest. Repeating packaging produces the same
archive checksum. The generated archive and companion checksum are in `dist/`.

Direct file-origin browser automation was blocked by environment policy. Testing
used localhost; manually check direct file opening in your intended browser.
See [release notes](release-4.0.0.md) for supported formats and practical limits.
