# consults.dk

Statisk hjemmeside for CONSULTS ApS (dansk og engelsk). Siden udgives fra `main`
(se `CNAME`).

## Struktur
- `/` og `/en/` – forsider
- `plc-programmering/`, `hmi-scada/`, `plc-fejlfinding/`, `viden/` og tilsvarende under `en/`
- `sitemap.xml` og `robots.txt` – skal opdateres, når sider tilføjes eller ændres
- `tests/consults-site-check.mjs` – test uden afhængigheder

## Test
```
node tests/consults-site-check.mjs
```
Testen kører også automatisk på pull requests (GitHub Actions).

## Regler for dette offentlige repository
- Ingen adgangskoder, API-nøgler, SMTP-oplysninger eller interne planer. Alt her er offentligt.
- Arbejd i en branch og åbn en pull request i stedet for at skrive direkte til `main`.
- Opdater `lastmod` i `sitemap.xml` kun for sider, der faktisk er ændret.
