# TripWise — Smart Travel Planner

TripWise is a responsive single-page travel planning web application built with **HTML, CSS, and vanilla JavaScript (ES Modules)**. It combines live data from public APIs with user-created trip plans persisted in `localStorage`.

## Features

### Mandatory Features
- **Destination Search** — Search cities worldwide via Open-Meteo Geocoding with validation, loading, empty, and error states.
- **Weather Dashboard & 7-Day Forecast** — Current temperature, condition, wind speed, humidity, rain probability, sunrise/sunset, local time, timezone, and a 7-day forecast.
- **Currency Converter** — Live conversion via Frankfurter API with full validation, currency swap, loading state, and error handling.
- **Itinerary Builder** — Add, edit, and delete activities grouped by date, sorted by start time, and filterable by date and category.
- **Budget Management** — Automatic calculation of total budget, spent, remaining, daily average, category breakdown, and progress bar.
- **Saved Trips & Persistence** — Save, open, edit, duplicate, and delete trips stored safely in `localStorage` (with recovery from corrupted data).
- **Responsive SPA** — Works seamlessly across desktop and mobile without full-page reloads.

### Advanced Features Implemented
- **Debounced Search + Request Cancellation (`AbortController`)**
- **Overlapping Activity Conflict Detection** (both live in the modal and as a banner in the itinerary)
- **Side-by-Side Destination Comparison** (parallel fetching with independent error handling)
- **Dark Mode** (persisted in `localStorage`)
- **Duplicate Trip & Favourite Destinations**
- **Export Trips (JSON) & Print Itinerary**

## APIs Used
- [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api) — City search, coordinates, timezone, population.
- [Open-Meteo Weather API](https://open-meteo.com/en/docs) — Current weather and 7-day forecast.
- [Frankfurter API](https://www.frankfurter.dev/) — Live exchange rates and currency conversion.

## How to Run Locally
Because the project uses ES modules (`type="module"`), serve it over a local HTTP server instead of opening `index.html` via `file://`:

```bash
# Option 1: Python
python -m http.server 8000

# Option 2: Node.js (npx)
npx serve .
```

Then open `http://localhost:8000` in your browser.

## Project Structure
```text
TripWise/
├── index.html
├── css/styles.css
├── js/
│   ├── app.js              # Entry point, routing, event delegation
│   ├── state.js            # Central reactive state store
│   ├── storage.js          # Safe localStorage persistence
│   ├── api.js              # Open-Meteo & Frankfurter API clients
│   ├── validation.js       # Form rules & overlap detection
│   ├── utils.js            # Formatting, debounce, weather codes
│   ├── ui/states.js        # Loading, error (retry), empty, toast UI
│   └── features/
│       ├── search.js       # Debounced search & favourites
│       ├── weather.js      # Weather hero & 7-day forecast
│       ├── currency.js     # Currency converter
│       ├── compare.js      # Parallel destination comparison
│       ├── trips.js        # Saved trips CRUD & duplication
│       ├── itinerary.js    # Activity CRUD, filtering, overlaps
│       └── budget.js       # Budget summary & category progress
└── README.md
```

## Known Limitations
- Currency conversion uses Frankfurter's supported currencies (e.g., INR, USD, EUR, GBP, JPY, etc.).
- Data is stored locally in the browser (`localStorage`); there is no backend sync or user authentication.
