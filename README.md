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
bundle install          # first time only
bundle exec pod install # first time, and whenever native deps change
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
screens/StoriesScreen.tsx    Main screen: feed selection, pagination, refresh, errors
services/hackerNewsApi.ts    Hacker News Firebase API client
components/                  ErrorBanner, FeedSelector, LoadingFooter, StoryItem
types/story.ts                Feed and Story types
constants/paginations.ts     Pagination page size
utils/time.ts                 Relative time formatting
```

## Smaller improvements

Not implemented, but worth doing next:

- Error banner auto-dismisses after 3s with no retry action; a manual "Retry" button would be more useful than waiting it out.
- No empty state UI if a feed returns zero stories.
- `StoryItem` isn't memoized, so the whole list re-renders on every state change.
- No ESLint config file, even though `yarn lint` is wired up in `package.json`.
