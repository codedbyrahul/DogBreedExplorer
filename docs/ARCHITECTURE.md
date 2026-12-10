# Architecture

Tripare AI is a React Native application organized by responsibility. `App.tsx` installs the safe-area provider and typed React Navigation stack. `BreedExplorerScreen` owns list and filter state; `BreedDetailsScreen` owns the selected breed tabs and refresh. `dogApi.ts` owns HTTP requests, retry behavior, and cached dataset persistence. Shared API shapes live in `src/types/breed.ts`; navigation routes live in `src/navigation/types.ts`; light and dark palettes live in `src/theme/colors.ts`. An app-level error boundary presents a recovery action if a screen throws while rendering.

At launch the screen reads AsyncStorage first and displays that catalogue while refresh runs. It requests page one of `/breeds` with 48 records per page, reads server pagination metadata, then fetches remaining pages in windows of two. Breed records merge by API id, with fresh records replacing cached records. `/groups` loads alongside page one. Partial page or group failures preserve successful fresh pages and cached records and show a warning with the last complete sync time.

```mermaid
flowchart LR
  A[Dog API v2] -->|pages + groups| B[dogApi service]
  B -->|save dataset| C[AsyncStorage cache]
  C -->|fallback on request failure| B
  B -->|breeds + groups| D[Breed explorer screen]
  D --> E[Search and filters]
  E --> F[Virtualized grouped list]
  F --> G[Breed detail]
  G --> H[Overview / Traits / Gallery]
```

## Offline and errors

Network requests retry up to three times with exponential delays. A complete sync updates the local dataset cache and sync timestamp. If some requests fail, the screen keeps cached data visible, merges successful pages, and displays a partial/offline status. NetInfo triggers a sync when connectivity returns. If there is no saved dataset, it displays an error and retry action. Breed image URLs are retained in the cached dataset; React Native's image view handles image loading and platform caching.

AsyncStorage schema `tripare.breeds.v1` stores `{ breedsById: Record<string, Breed>, groupsById: Record<string, BreedGroup>, syncedAt: number }`. The reader accepts the earlier array snapshot and normalizes it on the next write. This single JSON snapshot keeps the current mobile cache simple, though a much larger catalogue could move to SQLite tables keyed by id.

## Navigation

The app uses a typed React Navigation native stack with `BreedExplorer` and `BreedDetails` routes. The list passes the selected breed and its group label to the detail route, so returning preserves search and filter state while the detail screen refreshes from `/breeds/:id`. Android registers `RNScreensFragmentFactory` in the activity for screen state restoration.
