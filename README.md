# TripWise — Smart Travel Planner

[Open TripWise](https://devtanishqx.github.io/TripWise/) · [Source code](https://github.com/DevTanishqX/TripWise) · [Project brief](./project.md)

## Problem statement

A traveller planning a few days in another country needs to answer three questions. What will the weather be like? How much can I spend in the local currency? Will the activities fit into the time and money I have? Checking a forecast, a currency converter and a separate list of plans makes it easy to miss a clash or count an expense twice.

TripWise puts those decisions on one page. It uses HTML, CSS and vanilla JavaScript modules. The APIs supply current information. The browser keeps the trips you create.

## Try a trip

1. Search for **Paris** and select **Paris, France**. Check the local time, current weather and seven-day forecast.
2. Choose **New Trip**. Pick five days, enter a budget of ₹85,000 and save. You can also start from **Saved Trips** and search inside the trip form.
3. In **Itinerary**, add a museum visit for ₹2,450 and lunch for ₹1,650 on the same day. The day total should be ₹4,100. Try a free walk and check that the total stays the same.
4. Set lunch to start before the visit ends. Check the overlap warning, then edit the time. Use the date and category filters to find one activity.
5. Compare Paris with London. Return to **Saved Trips**, open the Paris trip and refresh. The itinerary and budget should still be there.

## Screenshots

The examples use a sample Paris itinerary. Weather and exchange rates reflect the time the screenshots were taken.

### Dashboard, forecast and budget

![Paris dashboard with a seven-day forecast, INR to EUR conversion and expenses by category](dashboard.png)

### Day-wise itinerary

![Five activities with time slots, locations, filters and daily totals](itinerary.png)

### Phone layout

<img src="phone.png" alt="Phone view with a full-width city search, stacked weather card and bottom navigation" width="320">

## Completed features

- Search by city, distinguish places with the same name, and view the region, country, coordinates, population and timezone.
- Check weather conditions, wind, humidity, rain probability, sunrise, sunset, local time and the next seven days. Refresh weather and rates from the header.
- Convert an amount, swap the currencies and check the rate and its date. Opening a trip uses its own budget and currency.
- Create, rename, edit, reopen and delete trips. Each trip has a destination, dates, notes and a budget.
- Add, edit and remove activities. Group them by date, sort by start time and filter by category or date.
- Track estimated spending by day and category, daily average, remaining budget, percentage used and overspending.
- Keep saved trips, favourites, the last active trip, theme and preferred currency across refreshes.

## Advanced features

- Compare two destinations side by side. Each city has its own loading and error state.
- Wait 350 ms after typing stops before searching. Cancel superseded requests.
- Flag overlapping activities on the same day and show the activity names.
- Save favourite cities, switch themes and duplicate a trip with independent activity IDs.
- Print the itinerary or export trips and favourites as JSON from Settings.

## APIs and data credits

| Service | What TripWise uses |
| --- | --- |
| [Open-Meteo Geocoding](https://open-meteo.com/en/docs/geocoding-api) | City matches, coordinates, timezone and population from [GeoNames](https://www.geonames.org/) |
| [Open-Meteo Weather](https://open-meteo.com/en/docs) | Current conditions and seven daily forecasts |
| [Frankfurter](https://frankfurter.dev/) | The most recent reference rate for a currency pair, including INR to AED |

Weather and location data are credited to [Open-Meteo](https://open-meteo.com/) and GeoNames under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The interface rounds temperatures and coordinates and translates weather codes into labels and icons.

## How the code works

### DOM manipulation and events

[app.js](js/app.js) switches the visible section by changing CSS classes. Search results and activities are created after the page loads. Each button carries a record ID in a `data-*` attribute. A shared click listener uses `closest()` to find the button even if someone clicks an icon inside it. This is event delegation.

For example, saving an activity updates the active trip in [itinerary.js](js/features/itinerary.js). The change notifies the listener in [app.js](js/app.js), which redraws the itinerary, saved trips and [budget summary](js/features/budget.js). The budget is recalculated from all activities, so changing a filter only changes the visible list. User-entered text is escaped before it goes into an HTML template.

### Asynchronous JavaScript

[api.js](js/api.js) uses `fetch`, checks `response.ok` and reads the JSON with `async/await`. Selecting a city starts weather and currency requests independently. Each uses an `AbortController` to stop older requests. If you switch from Paris to London while Paris is still loading, the older response cannot replace London's information. [compare.js](js/features/compare.js) uses `Promise.allSettled` so one failed lookup leaves the other city visible.

### LocalStorage

[storage.js](js/storage.js) converts the saved data to JSON under `tripwise_app_data_v1`. On reload, it parses and checks the records, skips damaged entries and restores a valid active trip. It fetches fresh weather and exchange rates when the trip opens. Saving an activity updates the same trip instead of creating a second copy.

### Validation and errors

[validation.js](js/validation.js) checks names, dates, amounts, currencies and activity times. A trip needs a selected city and positive budget. A free activity is valid. Activity dates must stay within the trip. A time clash produces a warning so the traveller can decide whether to keep it.

The forms keep entered values when validation fails. Searches show a prompt, a loading message, results, or a useful empty state. Failed lookups offer a retry. The header, trip form and search page keep separate requests so retrying one does not clear the others.

### Responsive behaviour

[styles.css](css/styles.css) uses Grid and Flexbox. At 1,024 px and below the dashboard and comparison cards stack. At 768 px and below the search moves onto its own row, the sidebar becomes a menu, and bottom navigation appears. Forecast cards scroll horizontally. Dialogs scroll internally so the save and cancel controls remain reachable.

## Run locally

From the repository folder, run one of the following commands.

```sh
python3 -m http.server 8000
```

Or use Node.js.

```sh
npx serve . -l 8000
```

Open [localhost on port 8000](http://localhost:8000/). Use an HTTP server because the app imports JavaScript modules. No build step or API key is required.

## Known limitations

- A trip uses one main destination. Activities can have different locations. Comparison uses the first city match for each name.
- The forecast starts today, even if the trip is months away. Exchange rates are reference rates and can differ from card or cash rates.
- The converter supports a selection of currencies. If a country has no currency mapping, choose a supported currency manually. Enter all activity costs in the trip currency.
- Trips stay in this browser on this device. Clearing site data removes them. The JSON export is a backup for reference. The app cannot yet import it.

## Future improvements

Add multi-city stops within one itinerary, import a validated JSON backup, and show forecast details alongside activities that fall within the forecast window.
