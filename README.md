# Calendario ASD Aurelio SG

Applicazione indipendente con frontend statico, Netlify Functions e database Neon PostgreSQL.

## Requisiti database già predisposti

Tabelle `matches`, `settings`, `admin_credentials` nello schema `public`.
La tabella `matches` deve includere: `id`, `match_code`, `match_day`, `match_date`,
`match_time`, `home_team`, `away_team`, `venue`, `address`, `city`, `result`,
`notes`, `weekday`, `location_raw`, `created_at`, `updated_at`.

La tabella `admin_credentials` deve includere `username`, `password_hash`, `updated_at`.

## Variabili d'ambiente Netlify

Configurare in Site configuration → Environment variables:

- `DATABASE_URL`: stringa di connessione Neon PostgreSQL (preferibilmente pooled).
- `SESSION_SECRET`: stringa casuale lunga, almeno 32 caratteri.
- `ADMIN_SETUP_TOKEN`: token segreto temporaneo per creare il primo amministratore.

Non inserire mai queste credenziali nel frontend o in un repository pubblico.

## Pubblicazione

Collegare il repository GitHub a un nuovo sito Netlify. Build command vuoto; publish directory `.`.
Netlify installerà le dipendenze e pubblicherà le Functions.

## Primo accesso

Al primo avvio, se non esiste ancora un amministratore, l'app mostra la configurazione iniziale.
Inserire username, password e il valore di `ADMIN_SETUP_TOKEN` configurato su Netlify.
Dopo la creazione, l'app mostra il normale accesso amministratore.
Rimuovere o cambiare `ADMIN_SETUP_TOKEN` nelle variabili Netlify dopo la configurazione iniziale.

Attenzione: le Netlify Functions leggono le variabili d'ambiente al momento del deploy.
Dopo aver creato o modificato `ADMIN_SETUP_TOKEN` è necessario eseguire un nuovo deploy,
altrimenti la Function continua a usare il valore precedente e risponde "Token di configurazione non valido".
