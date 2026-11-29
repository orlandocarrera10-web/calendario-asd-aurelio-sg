# Calendario ASD Aurelio SG

Applicazione indipendente con frontend statico, Netlify Functions e database Neon PostgreSQL.

## Requisiti database già predisposti

Tabelle `matches` e `settings` nello schema `public`.
La tabella `matches` deve includere: `id`, `match_code`, `match_day`, `match_date`,
`match_time`, `home_team`, `away_team`, `venue`, `address`, `city`, `result`,
`notes`, `weekday`, `location_raw`, `created_at`, `updated_at`.

## Variabili d'ambiente Netlify

Configurare in Site configuration → Environment variables:

- `DATABASE_URL`: stringa di connessione Neon PostgreSQL (preferibilmente pooled).
- `SESSION_SECRET`: stringa casuale lunga, almeno 32 caratteri.
- `ADMIN_USERNAME`: username dell'amministratore.
- `ADMIN_PASSWORD`: password dell'amministratore (segnare la variabile come segreta).

Non inserire mai queste credenziali nel frontend o in un repository pubblico.

## Pubblicazione

Collegare il repository GitHub a un nuovo sito Netlify. Build command vuoto; publish directory `.`.
Netlify installerà le dipendenze e pubblicherà le Functions.

## Accesso amministratore

Le credenziali dell'amministratore sono definite esclusivamente dalle variabili segrete
`ADMIN_USERNAME` e `ADMIN_PASSWORD` su Netlify: non sono presenti nel codice né nel database.
Se una delle due variabili manca, l'accesso amministratore resta disabilitato.

Le Netlify Functions leggono le variabili al momento del deploy: dopo averle create o
modificate (ad esempio per cambiare password) è necessario eseguire un nuovo deploy.
