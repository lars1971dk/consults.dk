# CONSULTS API (kontakt og statistik)

Selvstændig API for consults.dk (kontaktformular og besøgsstatistik) (Vercel, root directory `contact-service`).
Den deler ingen kode, projekt eller miljøvariabler med solidtec.dk.

- `POST /api/contact` – kun fra `https://consults.dk` og `https://www.consults.dk`.
- Mail sendes fra og til `info@consults.dk`; svar går til besøgende. Kopi til afsender kun ved `copyToSender: true`.
- Svar: `{ok, copyRequested, copySent}`. Fejler kopien, er forespørgslen stadig sendt (`copySent:false`).
- Honeypot-feltet `website`, størrelsesgrænse (5 kB) og 30 forespørgsler/time (kræver Blob-store; uden den springes grænsen over).

## Miljøvariabler (kun i Vercel, aldrig i repoet)
| Navn | Krav |
|---|---|
| `CONSULTS_SMTP_HOST` | påkrævet |
| `CONSULTS_SMTP_PASSWORD` | påkrævet, Sensitive |
| `CONSULTS_SMTP_PORT` | valgfri, standard 465 |
| `CONSULTS_SMTP_USER` | valgfri, skal være `info@consults.dk` |
| `CONSULTS_CONTACT_RECIPIENT_EMAIL` | valgfri, standard `info@consults.dk` |
| `BLOB_READ_WRITE_TOKEN` | valgfri (opret en Blob-store i projektet for rate limit) |

## Test
```
cd contact-service && pnpm install && node --test
```

## Besøgsstatistik og dashboard
Samme opbygning som SOLIDTEC-dashboardet, men helt adskilt (egen kode, egen Blob-store, ingen delte nøgler).

- `GET /api/view?site=consults&page=<side>` – tællebillede på de 36 offentlige sider. Kun godkendte sidenavne tælles (se `lib/core.js`). Ingen cookies, ingen IP, referrer, fuld URL eller besøgs-id gemmes. DNT/GPC og kendte bots tælles ikke.
- `GET /api/report?days=7|30|90` – rapport, kun fra consults.dk og kun med login-session.
- `POST /api/login` – engangslink på mail til `info@consults.dk` (gælder 15 min., højst 2 pr. time), session i 1 time.
- `GET/PUT /api/settings` – IP-adresser, der ikke skal tælles (fx egne testbesøg).
- Henvendelser: når kontaktformularen er leveret, tælles én henvendelse (kun dato – intet navn, ingen mail, besked eller IP). Egne udelukkede IP'er og fejlede leverancer tælles ikke. Dashboardet viser antal og andel af sidevisninger.
- Dashboardet viser: sidevisninger, i dag, gennemsnit, henvendelser, tidsserie med sammenligning, trafikkilder (søgemaskiner, direkte, LinkedIn m.fl. – uden referrer-URL), mest sete sider (med sti), sprog, lande, enheder og CSV-eksport.
- `GET /api/cleanup` – dagligt cron-job (kl. 04:00 UTC): sletter visninger og henvendelsestællinger ældre end 90 dage samt gamle login-linker og rate-limit-filer.
- Dashboardet ligger på `https://consults.dk/dashboard/` (`dashboard/`), er `noindex` og ikke i sitemap.

Tallene er sidevisninger, ikke unikke personer. Land er et skøn fra Vercels header, enhed er en grov kategori.

### Ekstra miljøvariabler til statistikken (kun i Vercel)
| Navn | Krav |
|---|---|
| `BLOB_STORE_ID` eller `BLOB_READ_WRITE_TOKEN` | **påkrævet** for statistik og login (privat Blob-store forbundet til projektet) |
| `DASHBOARD_ACCESS_KEY` | påkrævet, Sensitive: signeringsnøgle til login (mindst 12 tegn, gerne 48+) |
| `CRON_SECRET` | påkrævet, Sensitive: beskytter det daglige oprydningsjob |
| `DASHBOARD_ADMIN_EMAIL` | valgfri, standard `info@consults.dk` |

Mail til login sendes med de samme `CONSULTS_SMTP_*`-variabler som kontaktformularen.
