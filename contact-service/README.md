# CONSULTS kontakt-API

Selvstændig kontakt-API for consults.dk (Vercel, root directory `contact-service`).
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
