# Tripare AI — Dog Breed Explorer

A React Native and TypeScript breed guide. Browse and search the Dog API catalogue, filter breeds, inspect breed traits and image credits, and revisit the last synced catalogue offline.

## Quick start

```sh
npm install
cp .env.example .env
cd ios && bundle exec pod install && cd ..
npm run ios
# or
npm run android
```

The Dog API is public and does not require an API key. The `.env` file is included as a setup placeholder; the app currently has no environment-specific variables.

## What’s included

- Breed list grouped by breed group, with virtualized rows and thumbnails.
- 250 ms debounced local search across breed names and alternate names.
- Multi-select breed group filters, size and coat filters, hypoallergenic filter, and a family-trait threshold.
- Breed detail tabs for overview, trait ratings, and an image gallery with available attribution.
- Pull to refresh, retry with exponential backoff, a NetInfo-based background resync when connectivity returns, and an offline indicator with last sync time.
- AsyncStorage cache for breed and group data. Images use React Native's image cache; original image URLs and attribution are retained.
- Light and dark appearance toggle.

## Architecture and decisions

See [architecture](docs/ARCHITECTURE.md) and [decisions](docs/DECISIONS.md) for the data flow, persistence, API strategy, and trade-offs.

## Performance and screenshots

The list uses `SectionList` windowing and requests compact thumbnails. The Android Metro release bundle is 1,216,371 bytes; simulator FPS, memory, and install-size profiling are not available in this environment. See [performance report](docs/PERFORMANCE.md) for the breakdown and screenshot status.

Screenshots should be captured on a simulator or device and saved under `docs/screenshots/` for light and dark list views, filters, breed details/gallery, and offline mode.

## Project layout

```text
.
├── App.tsx
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DECISIONS.md
│   ├── PERFORMANCE.md
│   └── screenshots/
├── src/
│   ├── components/
│   ├── navigation/
│   ├── screens/
│   ├── services/
│   ├── theme/
│   ├── types/
│   └── __tests__/
├── .env.example
└── package.json
```
