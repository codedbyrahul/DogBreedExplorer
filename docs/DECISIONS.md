# Technical decisions

## State management

React state and memoized selectors are used because the application has one main screen and one selected-detail view; state remains scoped to the screen that owns it. The catalogue is deduplicated by API id during ingestion, and search/filter results are derived from that canonical list rather than copied into another mutable store. This keeps the small app's update path easy to audit. If catalogue editing or additional screens begin sharing mutable state, move the catalogue into a reducer-backed context or a dedicated store.

## Persistence

AsyncStorage stores the last successful breed and group dataset as JSON. The data is read only after a network failure, so the app can show cached results while clearly marking them as stale/offline. The full dataset is small enough for this simple cache strategy; image bytes are left to the native image cache rather than copied into AsyncStorage.

List rows request the API's thumbnail variant. The detail hero and swipe gallery request the large variant only when a breed is opened. The app persists image URLs and attribution with the catalogue; it does not duplicate image bytes into the dataset cache or prefetch all gallery images.

## API layer

The Dog API v2 uses JSON:API response envelopes. The service reads page metadata rather than assuming a fixed number of pages, requests 48 records per page, de-duplicates by id, and retries transient failures up to three times with exponential delays. Remaining pages are fetched in a concurrency window of two to limit simultaneous JSON payloads. A page failure does not discard successful pages: successful records merge by id over cached records and the UI identifies the refresh as partial. The API requires no key.

## Navigation and rendering

The app uses a typed React Navigation native stack for list and detail routes. `SectionList` groups rows and virtualizes them for large catalogues. Search and filters are applied in memory after a 250 ms search debounce to avoid extra API requests for each keystroke. Opening a detail screen refreshes that breed by id, while the selected list record remains available for offline display.

## Size and coat buckets

Size is derived from the maximum male/female weight range: below 10 kg is Small, below 25 kg is Medium, below 45 kg is Large, and 45 kg or above is Giant. Users can select multiple size bands and coat lengths at once. Coat filtering uses the API's coat length value. These are product-side buckets because the API does not expose a normalized size category.

## Rich row payload trade-off

The 283-row target is modest for `SectionList`; the heavier cost is retaining rich nested records (traits, coat/origin, alternate names, and up to nine image descriptors) while filtering and rendering. Rows intentionally project only the breed name, group, coat label, and first thumbnail into native views. Full descriptions, trait sets, attribution, and gallery URLs remain in the shared breed record and are read only on the detail screen. This keeps list cells light without throwing away source data needed offline.
