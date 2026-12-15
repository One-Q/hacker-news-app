# Hacker News

A React Native app that browses [Hacker News](https://news.ycombinator.com) using the official [Firebase HN API](https://github.com/HackerNews/API). Built for the senior frontend assignment (see `assignment_frontend_senior.pdf`).

## Features

- Browse **Top**, **New**, and **Best** story feeds, switchable via the feed selector.
- Infinite scroll pagination (20 stories per page) with a loading footer and an end-of-list message.
- Pull-to-refresh.
- Tap a story to open its URL in the device browser.
- Error banner for failed requests, with automatic in-flight request cancellation when switching feeds or refreshing.

## Requirements

- Node >= 22.11.0
- Yarn
- For Android: Android Studio + an emulator or device, JDK, Android SDK.
- For iOS (macOS only): Xcode, CocoaPods.

See the React Native [Set Up Your Environment](https://reactnative.dev/docs/set-up-your-environment) guide if you haven't configured a React Native dev environment before.

## Getting started

Install dependencies:

```sh
yarn install
```

Start Metro:

```sh
yarn start
```

In a separate terminal, build and run the app:

```sh
# Android
yarn android

# iOS
npx pod-install
yarn ios
```

## Testing

```sh
yarn test       # run the Jest suite
yarn lint       # run ESLint
npx tsc --noEmit  # type-check
```

## Project structure

```
src/screens/StoriesScreen/       Main screen: feed selection (StoriesScreen) and per-feed list (FeedList)
src/hooks/useStories.ts          Fetching, pagination, caching, refresh and error state
src/services/hackerNewsApi.ts    Hacker News Firebase API client
src/components/                  ErrorBanner, FeedSelector, LoadingFooter, StoryItem
src/types/story.ts                Feed and Story types
src/constants/paginations.ts     Pagination page size
src/utils/time.ts                 Relative time formatting
```

## Loading, switching feeds, and error handling

- **Initial load** shows a full-screen spinner. **Load more** (infinite scroll) shows a footer spinner instead, since only the next page is loading and the existing list shouldn't disappear.
- **Switching feeds**: each feed (`top`/`new`/`best`) is cached in memory after its first successful load, so revisiting a feed already loaded this session shows it instantly with no extra network request, per the assignment's "avoid unnecessary requests" requirement. Any in-flight request is aborted before a new one starts, so a slow response for a feed you've navigated away from can't overwrite the feed you're now viewing with stale data. The list is also remounted per feed (`key={feed}`) so each tab starts scrolled to the top rather than inheriting the scroll position left over from whichever feed you were on before.
- **Refresh** (pull-to-refresh) always re-fetches from the network and overwrites the cache, since the point of refreshing is to bypass whatever's cached.
- **Error cases**:
  - A feed-level failure (e.g. `topstories.json` fails) shows a dismissible error banner that auto-clears after 3s, and does not clear the list already on screen.
  - Per-story failures (a single `item/{id}.json` request failing, timing out, or resolving to `null`) are caught individually and that story is dropped rather than failing the whole page — one bad id shouldn't break the feed.
  - The story-id endpoints can include non-story items (jobs, polls, comments); those are filtered out since the UI only knows how to render stories.

## Smaller improvements

Not implemented, but worth doing next:

- Error banner auto-dismisses after 3s with no retry action; a manual "Retry" button would be more useful than waiting it out.
- Per-feed cache never expires; a TTL (or invalidate-on-app-resume) would avoid showing stale stories if the app is left open for a long time.
