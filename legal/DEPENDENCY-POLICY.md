# Dependency and asset licence policy

DrRecord is open source under the MIT License and distributed as a binary installer. Keeping it MIT, and keeping the installer lawful to redistribute, requires that everything inside it may be shipped that way. This policy keeps it so. It is enforced by tooling (below), not by memory.

## Rule 0: nothing enters without a recorded licence

Code dependencies, fonts, icons, cursors, wallpapers, sounds, ML models, sample media: each must have a known licence recorded **before** it is added. Unknown or missing licence means it cannot be used.

## Categories

| Category | Licences | Rule |
|---|---|---|
| **Allowed** | MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, Zlib, Unicode, CC0, 0BSD, SIL OFL 1.1 (fonts) | Use freely. Keep the notice. Recorded automatically in third-party notices |
| **Allowed with conditions** | MPL-2.0 | File-level copyleft. Fine to use unmodified. Do not modify MPL files without publishing those file changes. Prefer not to modify |
| **Allowed only as a dynamic library** | LGPL-2.1, LGPL-3.0 | Must be linked dynamically and replaceable by the user. Ship the licence text, a notice, and a way to obtain the library's source. The end-user agreement must not restrict what the LGPL permits (see below) |
| **Forbidden** | GPL (any version), AGPL, SSPL, BUSL (unless converted), "non-commercial", "research only", CC-BY-NC, CC-BY-SA for code or bundled assets, and anything with no licence | Never ship. Never copy code from it |

## Known traps (check these by name)

| Item | Problem | Use instead |
|---|---|---|
| x264, x265 | GPL | Hardware encoders; the operating system's software H.264 encoder |
| GIF quantisers and encoders under AGPL or GPL (including common high-quality ones) | Copyleft | A permissively licensed `gif` encoder and our own quantiser |
| Some AAC encoders (non-free codec licences) | Redistribution restrictions | The AAC encoder in the LGPL FFmpeg build, or the OS encoder |
| Popular video matting and segmentation models | Many carry GPL or non-commercial terms | A model with a verified permissive licence, or train our own |
| Cursor packs, icon packs, wallpapers, stock images | Often forbid redistribution or modification | Original art, or assets with a recorded permissive licence |
| System cursors and OS iconography of other companies | Trade dress and copyright | Original designs |
| Any FFmpeg build with `--enable-gpl` or `--enable-nonfree` | Makes the whole product subject to GPL or undistributable | An LGPL-only build, verified by inspecting its build configuration and encoder list before every release |

## FFmpeg checklist (LGPL build)

1. Configured **without** `--enable-gpl`, `--enable-version3` (unless LGPL-3 is intended and accepted), and `--enable-nonfree`.
2. No GPL-only libraries linked (x264, x265, xvid and similar).
3. Linked **dynamically**; the user can replace the DLLs.
4. LGPL licence text and the exact source version or a written offer to supply it are shipped.
5. The build configuration is verified by a script on every release, and a mismatch fails the build.

## Other projects

Studying how other tools behave is normal. Copying from them is governed by their licence.

- **Behaviour and ideas** (what a feature does, how a flow works) are not copyrightable. Describe them in our own words and implement them independently.
- **Code, constants copied from code, shaders, assets, strings, and documentation text**: never copied from a project whose licence is forbidden above. For permissively licensed projects, copying is allowed only with the notice kept and the origin recorded in the third-party notices.
- **Names, logos and trade dress** of other products are never used.
- When a behaviour is specified, it is specified as observable results and our own parameters, tuned on our own data.

## Process

1. **Adding a dependency:** open a change that adds it with its licence recorded. The automated audit must pass.
2. **Adding an asset:** record its source and licence in `assets/LICENSES.md` in the same change. A check fails the build if any file in `assets/` is unlisted.
3. **Adding a model:** record its licence and, where relevant, the training-data statement.
4. **Every release:** regenerate `THIRD_PARTY_NOTICES.md` from the lock files and the asset register, and review the diff.

## Enforcement tooling

| Tool | Job |
|---|---|
| `cargo-deny` (config in `deny.toml`) | Fails the build on a forbidden or unknown licence in Rust dependencies, and on known-vulnerable crates |
| A licence checker for the JavaScript side | Same for npm packages |
| Asset register check | Fails on an unlisted asset |
| FFmpeg configuration check | Fails on a non-LGPL build |
| Secrets scanner | Fails on committed credentials |

## Codec patents

H.264, HEVC and AAC involve patent licensing for products that distribute encoders or decoders. The plan relies on the operating system's and the GPU vendors' implementations and on a standard library build rather than shipping our own licensed-codec implementations. **Before commercial distribution at scale, obtain professional advice** on whether any further licence is needed for the chosen distribution model.

This document is an engineering policy, not legal advice.
