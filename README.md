# wt2-26-pashanov: Pokémon Team Builder

## Assignment 3 · PostgreSQL and API integration

Variant 26, Pokémon Team Builder · Yelnur Pashanov, ID 250574.
The application keeps the A1 calculator and A2 Express/EJS pages. Teams and their
rosters now live in PostgreSQL. The older assignment notes below describe the
previous layers of the project.

### Requirements and startup

Use Node.js 20 or newer, npm and PostgreSQL 16 or newer. Create a database named
`pokemon_builder` in PostgreSQL, then run the following from the project folder.

```powershell
npm install
Copy-Item .env.example .env
# Edit DATABASE_URL in .env to match your local database.
npm run db:setup
npm start
```

Open http://localhost:3000/teams. Run `npm test` in a second terminal. The
integration tests create and remove isolated schemas in the configured database,
so the database user needs permission to create schemas. The setup script can
be run again without duplicating the seed records. It does not reset existing
records. Keep your actual connection string in `.env`.

### Data model

```mermaid
erDiagram
  teams ||--o{ team_pokemon : contains
  pokemon ||--o{ team_pokemon : appears_in
  teams {
    uuid id PK
    text trainer_email
    text name
    text format
    int generation
    text description
    boolean is_public
    timestamptz created_at
    timestamptz updated_at
  }
  pokemon {
    uuid id PK
    int pokedex_id UK
    text name UK
    text_array types
    jsonb base_stats
    text sprite_url
    timestamptz created_at
  }
  team_pokemon {
    uuid id PK
    uuid team_id FK
    uuid pokemon_id FK
    int slot
    text nickname
    timestamptz created_at
  }
```

Each parent has a 1:N relationship with `team_pokemon`, giving teams and
Pokémon an M:N relationship. A team has at most six slots. The unique
`(team_id, slot)` and `(team_id, pokemon_id)` pairs prevent duplicate slots
and repeated Pokémon. Both foreign keys use RESTRICT so a referenced team or
catalog entry cannot be removed accidentally. Remove roster slots before
deleting a team. The schema indexes both foreign keys and the format filter.
Team names are unique without regard to case. The default trainer email
preserves compatibility with the A2 form, which has no trainer field.

### API

| Method | Path | Result |
| --- | --- | --- |
| GET | `/api/teams` | 200, `{ data, meta: { page, limit, total } }` |
| GET | `/api/teams/:id` | 200, team with Pokémon from one JOIN |
| POST | `/api/teams` | 201, created team and Location header |
| PUT | `/api/teams/:id` | 200, updated team |
| DELETE | `/api/teams/:id` | 204, or 409 when roster entries exist |
| GET | `/api/teams/:id/pokemon` | 200, roster array |
| POST | `/api/teams/:id/pokemon` | 201, new slot |
| DELETE | `/api/teams/:id/pokemon/:slot` | 204, remove a slot |
| GET | `/api/reports/team-roster` | 200, roster counts |
| GET | `/api/external/pokemon?q=pikachu` | 200, Pokémon metadata |
| GET | `/api/external/type?q=electric` | 200, type relationships |

List parameters are `q`, `format`, `sort`, `order`, `page` and
`limit` (1–50). Supported sort fields are createdAt, updatedAt, name and
generation. Team JSON contains name, format, generation, description,
isPublic and createdAt (YYYY-MM-DD). A roster entry accepts slot 1–6 and
either pokemonId (catalog UUID) or nameOrId (PokéAPI name or number).
Nickname is optional.

### Transactions and report

Adding a slot locks the team row, counts existing slots, optionally imports
PokéAPI metadata, inserts the roster entry and updates the team timestamp
inside one transaction. An error rolls back all changes. Removing a slot
also updates the team timestamp in a transaction.

The report query includes teams with empty rosters.

```sql
SELECT t.id, t.name, count(tp.id)::int AS "pokemonCount"
FROM teams t LEFT JOIN team_pokemon tp ON tp.team_id=t.id
GROUP BY t.id, t.name
ORDER BY count(tp.id) DESC, t.name;
```

### External data

The server calls [PokéAPI](https://pokeapi.co/) for Pokémon names, types,
base stats and sprites, and for type damage relationships. Responses contain
only the required fields. typeCount and weaknessCount are calculated on the
server. Successful results are cached in memory for ten minutes. The client
uses a five-second timeout and maps invalid input, missing resources,
upstream failures and timeouts to 400, 404, 502 and 504 respectively.
The base URL is configurable through `POKEAPI_BASE_URL`.

### Postman

Import both files from `postman/`, select the local environment and run the
collection in order. It saves the created team ID and the seed Pokémon ID.
For the 502 scenario, start a second application process in another terminal
with the following environment variables and the same database.

```powershell
$env:PORT = '3001'
$env:POKEAPI_BASE_URL = 'http://127.0.0.1:1'
node server.js
```

The collection uses `failureBaseUrl` for that request. Restore the variables
after stopping the second process. The regular server needs internet access
for live PokéAPI lookups.

### Screenshots

| Teams | Roster |
| --- | --- |
| ![Teams](docs/screenshots/a3-teams.png) | ![Roster](docs/screenshots/a3-roster.png) |

| Calculator | API detail |
| --- | --- |
| ![Calculator](docs/screenshots/a3-calculator.png) | ![API](docs/screenshots/a3-api-detail.png) |

### Decisions

The project uses node-postgres to keep SQL and transaction boundaries visible.
The repository returns the same team fields expected by the A2 pages.
PostgreSQL holds the roster relationship and enforces slot uniqueness.
PokéAPI data is imported when a new roster entry is requested by name.
The in-memory cache avoids repeating successful lookups during a session.

**Course:** Web Technologies 2 (Back End), WT (B) 1208 · **Assignment 1:** Server-Side Programming Fundamentals with Node.js
**Student:** Yelnur Pashanov, ID 250574
**Variant:** 26, Pokémon Team Builder (custom domain, approved by the instructor)

The Assignment 1 layer of the course application is a plain Node.js server (built-in `http` module, **no Express and no runtime dependencies**). The browser sends a form, the server validates it, calculates the damage of a Pokémon move with the domain's A1 calculator, saves the result to `data/history.json` and returns an HTML page or JSON. In the next assignments the same project grows into the Pokémon Team Builder (Express, PostgreSQL, MongoDB, REST API, JWT).

## The calculator

```
base     = ((2 × level / 5 + 2) × power × (attack / defense)) / 50 + 2
modifier = type multiplier × (1.5 if STAB) × (1.5 if critical)
max = floor(base × modifier),  min = floor(max × 0.85)
```

| Input | Rule |
| --- | --- |
| `level` | whole number 1–100 |
| `power`, `attack`, `defense` | whole number, at least 1 |
| `moveType`, `defenderType1` | one of the 18 types |
| `defenderType2` | optional, different from type 1 |
| `stab`, `crit` | `yes` or `no` |
| `defenderLevel` | optional, 1–100, used by the picker for the defender's defense |

Output: type multiplier (product over the defender types), category (**immune** grey, **not very effective** red, **neutral** yellow, **super effective** green), base damage (shown with one decimal) and the min–max range.

## How to run

Requires Node.js 20 or newer (tested on 22). There is nothing to install: `dependencies` is empty.

```bash
git clone <repository-url> && cd wt2-26-pashanov
npm install        # creates package-lock.json only, no packages are downloaded
npm test           # 40 tests, node:test
npm start          # http://localhost:3000
npm run dev        # restarts on file changes (node --watch)
```

### Environment variables

| Variable | Default | Meaning |
| --- | --- | --- |
| `PORT` | `3000` | Port of the server |
| `HISTORY_FILE` | `data/history.json` | Location of the history file |
| `STUDENT_NAME`, `STUDENT_ID` | values in `lib/config.js` | Shown in the footer and on `/about` |

## Pokédex picker (PokeAPI)

Choose the attacker, the defender and a move; the server asks [PokeAPI](https://pokeapi.co) and fills the form (IV 31, EV 0, neutral nature; physical or special stats by move class; STAB and defender types from the Pokémon). Following the PokeAPI fair use policy, answers are cached in memory and in `data/pokeapi-cache/` (only the needed fields), so each resource is downloaded once, also across restarts. Delete the folder to refresh. The defender level changes only the defender's defense stat. Without internet the manual form still works.

## Endpoints

| Method | Path | Success | Errors |
| --- | --- | --- | --- |
| GET | `/` | 200 HTML form | |
| GET | `/style.css` | 200 `text/css` | |
| POST | `/calculate` | 200 HTML result page, saves to history | 400 HTML page with all errors and the entered values; 413 if the body is larger than 10 KB |
| GET | `/api/calculate?level=…` | 200 JSON `{ input, result, calculatedAt }` | 400 JSON `{ "error": "ValidationError", "details": { "<field>": "<message>" } }` |
| GET | `/api/history?limit=` | 200 JSON array, newest first (`limit` 1–100, default 20) | 400 for an invalid limit |
| DELETE | `/api/history` | 204, empty body | |
| GET | `/api/history.csv` | 200 `text/csv`, `Content-Disposition: attachment; filename="history.csv"` (bonus) | |
| GET | `/app.js` | 200 JavaScript of the picker | |
| GET | `/api/pokemon` | 200 JSON list of names | 502 if PokeAPI is down |
| GET | `/api/pokemon-info?name=` | 200 JSON sprite, types, stats, moves | 400, 404, 502 |
| GET | `/api/matchup?attacker=&defender=&move=&level=` | 200 JSON form values | 400, 404, 422 (move without power), 502 |
| GET | `/api/effectiveness?moveType=&defenderType1=&defenderType2=` | 200 JSON multiplier and category (preview, not saved) | 400 |
| GET | `/about` | 200 HTML with name, student ID, variant, domain | |
| any | unknown path | | 404 (HTML, or JSON under `/api/`) |
| wrong method | known path | | 405 with an `Allow` header |
| any | storage problem | | 500 with a generic message, no stack trace |

Example:

```bash
curl "http://localhost:3000/api/calculate?level=50&power=80&attack=100&defense=100&moveType=electric&defenderType1=water&stab=yes&crit=no"
```

```json
{
  "input": { "level": 50, "power": 80, "attack": 100, "defense": 100, "moveType": "electric", "defenderType1": "water", "stab": true, "crit": false },
  "result": { "typeMultiplier": 2, "category": "super-effective", "label": "super effective", "color": "green", "baseDamage": 37.2, "minDamage": 94, "maxDamage": 111 },
  "calculatedAt": "2026-12-12T10:00:00.000Z"
}
```

## Screenshots

| Form | Result |
| --- | --- |
| ![Form](docs/screenshots/01-form.png) | ![Result](docs/screenshots/02-result.png) |

| 400 page (all errors, values kept) | Phone, 360 px |
| --- | --- |
| ![400 page](docs/screenshots/03-validation-errors-400.png) | ![Mobile form](docs/screenshots/04-form-mobile-360px.png) |

![Postman](docs/screenshots/05-postman.png)

## Project structure

```
server.js             creates the server, route table, request logging, error handling
lib/calculator.js     pure function: input object -> result object (no I/O)
lib/types.js          18-type chart and type multiplier (pure)
lib/validate.js       validation of the raw input, returns { ok, values, errors }
lib/storage.js        reads and writes data/history.json with fs/promises and a write queue
lib/http-utils.js     sendHtml, sendJson, readBody (10 KB limit), parseQuery, parseForm
lib/views.js          HTML rendering with escaping (result, error and about pages)
lib/pokeapi.js        PokeAPI client, cache and matchup numbers
lib/config.js         port, file locations, student name and ID
public/index.html     form page (a template with {{placeholders}} filled by views.js)
public/style.css      styles, responsive from 360 px
tests/                calculator, validation, storage and server tests (node:test)
data/history.json     history, created by the server if it does not exist (contains one seed record)
```

## Decisions

- **One route table.** Routes are a `Map` of `"METHOD /path"` to a handler. The 404 and 405 answers are produced in one place: a known path with another method gives 405 and an `Allow` header, an unknown path gives 404.
- **Body read as a stream with a limit.** `readBody` counts the bytes in the `data` events and stops with 413 above 10 KB. A declared `Content-Length` above the limit is rejected before reading.
- **Validation before conversion.** Strings are checked with a pattern before `Number()` is used, because `Number("")` is 0. All errors are returned at once, one per field, and the client-side limits (`min`, `max`, `required`) are the same as on the server.
- **A pure calculator and a write queue.** `calculator.js` has no I/O, so it is easy to test and is reused in Assignment 2. `storage.js` chains every write on one promise, so two simultaneous requests cannot overwrite each other's entry, and a file is written to a temporary name and renamed, so a crash cannot leave half a file.
- **Escaping.** Everything that comes from the user or from the history file is HTML-escaped before it is placed in a page.

---

---

## Assignment 2: Express 5 + MVC (`Team`)

### Page routes (EJS)
| Method | Path | Purpose | Success | Errors |
| --- | --- | --- | --- | --- |
| GET | `/` | Home page | 200 | — |
| GET | `/teams` | List with search (`?q=`), filter (`?format=`), sort (`?sort=&order=`), pagination (`?page=&limit=`) | 200 | 400 |
| GET | `/teams/new` | Empty creation form | 200 | — |
| POST | `/teams` | Create team | 303 redirect to `/teams/:id?msg=created` | 400 / 409 form with errors |
| GET | `/teams/:id` | Team details | 200 | 404 |
| GET | `/teams/:id/edit` | Prefilled edit form | 200 | 404 |
| POST | `/teams/:id` | Update team | 303 redirect to `/teams/:id?msg=updated` | 400 / 404 / 409 |
| POST | `/teams/:id/delete` | Delete team (with confirmation) | 303 redirect to `/teams?msg=deleted` | 404 |
| GET | `/calculator` | A1 damage calculator (EJS) | 200 | 400 |
| GET | `/about` | Student & variant info | 200 | — |

### JSON API endpoints
| Method | Path | Success | Errors |
| --- | --- | --- | --- |
| GET | `/api/teams` | 200 JSON array (`q`, `format`, `sort`, `order`) | 400 |
| GET | `/api/teams/:id` | 200 JSON object | 404 `{ "error": "NotFound", "message": "..." }` |
| GET | `/api/calculate` | 200 JSON calculation result | 400 `{ "error": "ValidationError", "details": ... }` |

### Business rule
Team names must be unique (case-insensitive). Attempting to create or rename a team to an already existing name throws a `CONFLICT` domain error in `services/teams.service.js`, which the centralized error handler maps to HTTP `409 Conflict` and displays on the form.

### Decisions
- **Strict MVC + Service separation:** Routes only wire paths and middleware; controllers handle `req`/`res` and share logic between EJS and JSON; `services/teams.service.js` holds filtering, sorting, and the uniqueness rule without touching `req`/`res`; `models/teams.repository.js` encapsulates `fs/promises` I/O with an atomic write queue.
- **App/server split:** `app.js` exports the configured Express app without listening on a port, allowing `supertest` in `tests/a2.test.js` to test endpoints cleanly while `server.js` starts the HTTP server.
- **Reusable middleware pipeline:** Registered in strict order (`urlencoded`/`json`/`static` → `logger` → routers → `notFound` → 4-arg `errorHandler`), with `validate(TEAM_SCHEMA)` shared by create and update and `loadTeam` shared by all `/:id` routes.
- **XSS protection:** All user-provided fields in EJS templates are escaped with `<%= %>`; `<%- %>` is used solely for layout partials.

### A2 Screenshots
| List with filters | Form validation (400) |
| --- | --- |
| ![List](docs/screenshots/a2-list-filters.png) | ![Errors](docs/screenshots/a2-form-errors.png) |

| Team details | 404 page | XSS `<script>` escaped |
| --- | --- | --- |
| ![Details](docs/screenshots/a2-details.png) | ![404](docs/screenshots/a2-404.png) | ![XSS](docs/screenshots/a2-xss-test.png) |
