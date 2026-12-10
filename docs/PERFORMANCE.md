# Performance report

## Targets

- Initial display from cached data: under 3 seconds.
- List scroll: target 60 FPS across the loaded catalogue.
- Memory: target under 150 MB during normal scrolling.
- Main JavaScript bundle: record the release bundle size for the target platform.

## Implementation choices

- `SectionList` renders the grouped list with a bounded render window (`initialNumToRender=12`, `maxToRenderPerBatch=12`, `windowSize=9`).
- Thumbnails are requested for list rows; larger image variants are loaded on the detail screen.
- Filtering runs against the in-memory catalogue and is memoized from its inputs.
- Network pages are fetched concurrently after the first response reveals the page count.

## Measurements

The Android Metro release bundle was generated with `react-native bundle --platform android --dev false`. Simulator/device profiling was unavailable, so interaction and native package metrics are not estimated.

| Metric                  | Target                | Measured                    |
| ----------------------- | --------------------- | --------------------------- |
| Android Metro JS bundle | Record release output | 1,216,371 bytes (`dev=false`) |
| Generated Metro assets  | Record release output | 6,756 bytes across 18 files |
| Native dependency size  | Record release output | Not measured                |
| Total install size      | Record release output | Not measured                |
| Initial load with cache | < 3 s                 | Not measured                |
| Scroll frame rate       | 60 FPS target         | Not measured                |
| Memory during scroll    | < 150 MB              | Not measured                |

Capture the full grouped list while scrolling and record FPS/memory in the platform profiler. Save screenshots for the breed list in light and dark mode, filtered results, breed detail with traits/gallery, and the offline banner in `docs/screenshots/`.
