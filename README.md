# TripWise

[Open the travel planner](https://devtanishqx.github.io/TripWise/) · [GitHub repository](https://github.com/DevTanishqX/TripWise) · [Original capstone brief](https://github.com/harshscaler/webdev101-group-c/blob/main/class-28_async_await_and_project/project.md)

TripWise is a single-page travel planner built with HTML, CSS and vanilla JavaScript. A traveller can look up a place, compare the next seven days of weather, convert a budget, and organise each day of a trip.

## The problem

A plan often lives in several places. A museum time is in a note, a hotel payment is in a spreadsheet, and the forecast is in another tab. When the museum visit moves to a different day, both the schedule and that day's cost change. TripWise stores the cost with the activity, so editing one record updates both views.

![TripWise dashboard](dashboard.png)

## Run locally

GitHub Pages serves the HTML, CSS, JavaScript modules and assets directly from the main branch. There is no package installation, framework, API key or build step. Use a recent browser. Open a terminal in the folder that contains `index.html` and run

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000). Stop the server with Control+C. VS Code Live Server also works. Use a local HTTP server so the browser can load the JavaScript modules.

Each origin has its own storage. A plan created on localhost stays there, separately from the live website.

## Try a complete trip

1. The first visit includes an editable Kyoto example. Select **Day 2** to see its schedule. Open **Budget** to inspect the paid and planned totals.
2. Search for **Paris** in the header. Select the result in France. The destination view shows the local time, coordinates and weather. A search alone leaves the existing trip untouched. Opening **Itinerary** or **Budget** during a preview lets you start a new trip or return to your saved one.
3. Choose **Plan this trip**. Name the trip, set the dates and enter a budget such as ₹60,000. Add London as a second destination if desired. Select a matching result before saving.
4. Add a museum visit from 09:00 to 10:00 for ₹1,250. Try adding a second visit starting at 09:30. The form explains the conflict. Starting at 10:00 is valid.
5. Click the activity to see notes, get directions, edit or delete it. Click **Planned** to record a payment. Change the cost to ₹1,450 and check that the remaining budget becomes ₹58,550.
6. Open **Saved trips**, duplicate the trip and change the copy. Refresh the page to check that both versions remain independent.
7. In **Itinerary**, use the print icon to print or save as PDF. Use the download icon for the complete JSON record.

## Features

| Area | Behaviour |
| --- | --- |
| Search and navigation | A persistent header and sidebar switch views without full reloads. Search accepts two or more characters and displays a region and country for each match. Press / to focus search, use the up and down keys to move through results, and press Enter to choose. Pressing Enter in a blank or one-character field shows a validation message. |
| Destination | Local time, time zone, coordinates, region and population when supplied. Multiple cities can belong to one trip. Select a city tab to change the weather and currency views. |
| Weather | Current conditions, temperature, humidity, wind, daily rain probability, sunrise and sunset. Each of seven forecast cards shows a high, low and condition. Each card includes a rain probability. Select a day to see a weather tip. |
| Currency | Choose a positive amount and two different currencies. The converter displays the result, rate and provider date. Swap the pair or refresh the rate. |
| Activities | Create, view, edit or delete a timed activity with location, category, destination, cost, notes and payment status. Filter by date or category, sort by start time, or choose a custom order. |
| Budget | Daily totals, cost by category, paid and unpaid amounts, balance after payments, projected remaining funds, average cost per trip day and a percentage ring. Select any dashboard category to see its activities across all days. Over-budget plans show the excess. |
| Saved trips | Open, rename, edit, reschedule, duplicate, export or delete a trip. Moving the start date moves its activities by the same number of days. |
| Comparison | Look up two places independently. Compare local time, coordinates, conditions, rain, seven-day temperatures and what 100 units of the home currency buy. |
| Feedback | Invalid forms retain their values. Requests show loading and retry controls. Empty searches, trips and days have explanations. |

### Reading the budget

For the Kyoto sample, ₹43,200 of ₹90,000 is allocated (48%). That includes ₹26,350 already paid (29.28%). The balance after payments is ₹63,650. Once the other ₹16,850 is paid, ₹46,800 will be left. Marking an activity as paid moves its cost from unpaid to paid without counting it twice.

### Advanced features implemented

- Debounced search waits 320 ms. Cancelling older requests prevents slow responses from replacing newer ones.
- Overlap detection checks the other activities on the same day.
- Multiple destinations per trip and two-city comparison.
- Favourites, light and dark themes, and duplication of an entire trip.
- JSON export and a print layout that includes every trip day with activities, even if the screen is filtered.
- Category charts, paid versus planned expenses and simple weather-based suggestions.
- Drag and drop within a day. Choose **Custom order** with **All categories** selected. Move buttons provide a keyboard and touch alternative. Times stay unchanged.
- A zoomable OpenStreetMap tile view and a directions link for each activity.

## Data sources

| Service | What goes out | What comes back |
| --- | --- | --- |
| [Open-Meteo geocoding](https://open-meteo.com/en/docs/geocoding-api) | City query | Matching places, coordinates and time zones from GeoNames |
| [Open-Meteo forecast](https://open-meteo.com/en/docs) | Latitude, longitude and requested fields | Current weather and seven daily records |
| [Frankfurter v2](https://frankfurter.dev/) | Source and target currency codes | Exchange rate and reference date |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | Map tile coordinates and zoom level | Raster tiles with on-map attribution |

An activity's directions link opens Google Maps with its destination when clicked. The app has no account system or server-side trip database. The converter multiplies the amount locally. Trip notes and the expense ledger stay in the browser.

## How the code works

| File | Purpose |
| --- | --- |
| [index.html](index.html) | Page structure, navigation, dialog and live notifications. |
| [css/styles.css](css/styles.css) | Layout, theme colours, phone navigation and print styles. |
| [js/app.js](js/app.js) | Entry point, event listeners and startup. |
| [js/state.js](js/state.js) and [js/navigation.js](js/navigation.js) | Track the current trip, change screens, save edits and refresh a destination. |
| [js/storage.js](js/storage.js) | Load and validate saved plans and migrate the previous data format. |
| [js/utils.js](js/utils.js) and [js/validation.js](js/validation.js) | Calculate costs, work with dates, check forms and detect scheduling conflicts. |
| [js/api.js](js/api.js) | Fetch weather, geocoding and exchange rates. |
| [js/forms.js](js/forms.js) | Create and edit trips and activities. |
| [js/features](js/features) | Search, weather, currency, budget, comparison, trips and itinerary. |
| [js/ui](js/ui) | Reusable controls, feedback, map tiles and page layouts. |

### DOM and events

Each screen is derived from `state`. The app renders lists from arrays and updates the matching section of the document. Buttons carry `data-action` values. A parent click listener uses `closest()` to identify the action and the activity ID. Newly created buttons work immediately. User-entered text is escaped before use in templates. Map tiles use `createElement` and `append`. The dialog updates `state.modalOpen` when shown or closed, including when Escape is pressed. This keeps the search shortcut inactive inside forms.

### Asynchronous JavaScript

`getJSON()` awaits `fetch()`, checks `response.ok`, reads JSON and clears a nine-second timeout in `finally`. Weather and conversion can finish in either order. Both city lookups start together. Each comparison column keeps its own results and errors. The comparison uses `Promise.allSettled` for the two cities. Each API call increments `state.pendingRequests` and decrements it in `finally`, including on errors and cancellations. The header stays busy until the count reaches zero. A cancelled search never replaces the current results. Failures can be retried independently.

### Storage and validation

`localStorage` holds one JSON object under `tripwise.v1`. It includes saved trips, their activities and destinations, favourites, the active trip ID, theme, temperature unit and home currency. Fresh API responses are kept in memory. The app validates restored data before drawing cards. The app attempts to keep a recovery copy and load any valid trips if saved data is damaged.

On the first visit from the previous GitHub Pages app, TripWise reads `tripwise_app_data_v1` on the same browser and origin. Existing costs start as planned. The previous records remain available for download in Settings. Invalid records are skipped with a warning, and previous scheduling conflicts are flagged for review. The new format takes precedence on later visits.

Trip names, destinations, dates and positive budgets are required. Activities need a title, location, valid date, positive duration and non-negative cost. Two time intervals conflict when the new start precedes the existing end and the new end follows the existing start. Edits skip the record being edited.

### Responsive layout

Desktop uses a sidebar and two-column dashboard. On smaller screens, navigation moves into a bottom bar and a menu, cards stack and forecast rows scroll horizontally. The activity dialog scrolls independently on short screens.

## Screenshots

The dashboard above and these views show the included Kyoto sample. Live readings and dates change over time.

[Phone layout](phone.png) · [Day-wise itinerary](itinerary.png)

![Itinerary and budget](itinerary.png)

## Testing

Run the optional tests with a recent Node.js version. They use built-in Node modules and mocked API responses.

```sh
node --test tripwise.test.js
```

Browser checks include a Paris–London trip, an overlapping activity, a confirmed payment, editing costs, reloading, filtering, duplicate and delete actions, and mobile navigation. To check network errors, set the browser's Network panel to Offline after loading the page. Refresh the weather, restore the connection and choose Retry.

## Limitations and next steps

- Forecasts cover the next seven days, regardless of booked dates. Only the Kyoto sample has a labelled example forecast if the weather service fails. A short built-in city list supports offline search suggestions.
- Each trip uses a single accounting currency. Remove or move activities before removing their city. Currency choices cover a selection of Frankfurter pairs. Rates are dated reference rates and may differ from a card provider's rate.
- Activities must start and end on the same calendar day. Overlap checks compare local clock times as entered, including when a trip has several time zones.
- Storage is local to the browser. Clearing site data removes the saved plans. JSON export is one-way.

## Future improvements

Add validated backup imports, overnight transfers and a route view that connects daily activities.

## Credits

Weather data by [Open-Meteo](https://open-meteo.com/) and place data by [GeoNames](https://www.geonames.org/). Exchange rates by [Frankfurter](https://frankfurter.dev/). Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The project includes [Lucide icon licensing](assets/icon-license.txt) and the [DM Sans font licence](assets/font-license.txt). Destination artwork was generated for this project. Unillustrated places use a generic airplane view.
