# 14. Release and distribution

DrRecord is free and open source (MIT). The source is public at
[github.com/FlinnZee/DrRecord](https://github.com/FlinnZee/DrRecord); installers are published on
its [Releases](https://github.com/FlinnZee/DrRecord/releases) page and linked from the website.

## Artifacts per release

| Artifact | Notes |
|---|---|
| `DrRecord.Setup.<version>-x64.exe` | NSIS installer, x64. ARM64 and Linux later |
| `latest.yml` and blockmap | Read by the in-app updater |
| SHA-256 checksums | In the release notes |
| Third-party notices | Shipped inside the app and in the repository |

## Building a release

```powershell
npm ci
npm run build:win
```

The installer lands in `release/<version>/`. Tag `vX.Y.Z`, then create the GitHub release with the
installer, `latest.yml` and the blockmap attached.

## Code signing

Not signed yet, so SmartScreen warns on first run. Signing is planned once a route is chosen
(an organisation-validated certificate, or a cloud signing service if eligible).

## Updates

The app checks this repository's releases (`electron-builder.json5` `publish`, and
`electron/update-checker.ts`). It sends nothing but the request for the latest release.

## Privacy

No telemetry, no analytics. Recordings, transcripts, models and caches stay on the device.

## Website

`site/` is published to GitHub Pages by `.github/workflows/pages.yml` at
[flinnzee.github.io/DrRecord](https://flinnzee.github.io/DrRecord/).
