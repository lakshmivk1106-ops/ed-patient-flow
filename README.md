# ED Patient Flow Dashboard

A browser dashboard for exploring synthetic emergency department arrivals, visit completion, and waiting times. All encounters and facilities are fictional; this is an analytics portfolio project, not a clinical decision tool.

## Run

Open `index.html` in any modern browser. No account, dependencies, or backend. Alternatively, run `python3 -m http.server 8000` in this folder and open http://localhost:8000. Run the test suite with `node --test test.cjs`.

## Explore

Choose one or both fictional ED facilities, an arrival shift, and a date range. The KPI cards, grouped daily trend, accessible table, and CSV download update to the same cohort. For an example, compare Central evening with North night across the same two weeks.

## Design & limitations

- The default dataset covers January 4–31, 2026. A seeded linear congruential generator produces repeatable synthetic visits.
- Completed visits are attributed to the **arrival** date, not the date of departure. There are two outcomes in this simulation: completed and left before seen; this is not a model of every real workflow.
- Arrival-to-clinician waits omit visits that ended before clinician contact. The median and P90 use linear interpolation. The percentage leaving before seen uses all arrivals as its denominator.
- The generator intentionally makes busy shifts more likely to have long waits. A dashboard pattern is an artifact of the simulation and cannot establish causality or describe a real facility.

`analysis.js` contains synthetic generation and pure aggregation functions. `app.js` binds the filters, renders the data, and exports the selected cohort. `test.cjs` checks calculations and exercises the dashboard’s script entry point with a minimal DOM stand-in; it is not a substitute for browser visual QA.

## Workflow
```mermaid
flowchart LR
  A["Seed synthetic encounters"] --> B["Filter by facility, shift, date"]
  B --> C["All arrivals: volume and left-before-seen rate"]
  B --> D["Seen visits: median and P90 wait"]
  C --> E["Dashboard cards, daily table, and CSV"]
  D --> E
```
