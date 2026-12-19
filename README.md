# LegerLens

A single-page, offline web app that helps Indonesian SMK teachers check report-card grade ledgers (*leger*) before importing them into e-rapot.

## The problem

e-rapot imports break for reasons that are hard to spot in a spreadsheet: a missing grade, a value below the minimum passing floor, a score outside 0–100, a duplicated NISN, or an empty subject column. Teachers usually find these only after the import fails, then rebuild remedial lists and class rankings by hand. LegerLens checks the ledger first and produces the remedial list and ranking in one pass.

## How to run

1. Open `index.html` in any modern browser.
2. Click **Muat CSV demo** to load the bundled sample, then **Analisis** to run the checks.

No install, no build step, no server. Everything runs in the browser and works offline.

## Features

- **Anomaly detection** — flags empty grades, grades below the minimum floor, grades outside 0–100, duplicate NISN, and empty subject columns.
- **Remedial list per subject** — students below the floor, grouped by subject.
- **Class ranking** — sorted by total/average, with ties broken by subject column order.
- **Print-friendly output** — black-and-white A4 layout for handing out or filing.

## Demo data

`demo.csv` is anonymized sample data. Names and NISN values are fictional; the structure matches a typical SMK leger export.

## Tests

```
node test.mjs
```

All assertions pass.

## How it was built

Built in one session with a coding agent routed through Fireworks Nexus. Nexus Auto sent routine coding work to cheaper, faster open-weight models while keeping the same workflow; usage is visible in Nexus Analytics.

## Limitations

- CSV input only — no `.xlsx` support.
- No backend, no accounts, no data leaves the browser.
- Duplicate NISN entries are counted once in the ranking.
- Grades outside 0–100 are still included in the ranking, but marked as anomalies.
