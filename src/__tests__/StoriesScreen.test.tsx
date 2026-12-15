/**
 * @format
 */

import React from 'react';
import { ActivityIndicator, FlatList, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ReactTestRenderer from 'react-test-renderer';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import ErrorBanner from '../components/ErrorBanner';
import { StoriesScreen } from '../screens/StoriesScreen';
import { fetchStories, fetchStoryIds } from '../services/hackerNewsApi';
import { Story } from '../types/story';

jest.mock('../services/hackerNewsApi');

// The real SafeAreaView renders a native host component that isn't
// available under react-test-renderer, so swap it for a plain View.
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
    SafeAreaView: View,
  };
});

const mockedFetchStoryIds = fetchStoryIds as jest.MockedFunction<typeof fetchStoryIds>;
const mockedFetchStories = fetchStories as jest.MockedFunction<typeof fetchStories>;

const makeStory = (id: number): Story => ({
  id,
  type: 'story',
  by: 'pg',
  time: 1_700_000_000,
  title: `Story ${id}`,
  score: id,
});

// findAllByProps matches both the composite View and its underlying host
// node, so filter down to the host element to get one match per story.
const findStoryItems = (root: ReactTestRenderer.ReactTestInstance) =>
  root.findAll(
    (node) => node.props.testID === 'story-item' && typeof node.type === 'string',
  );

// Pressable's composite element and the host node it renders both receive
// testID; only the composite exposes onPress, so pick that one.
const findByTestID = (
  root: ReactTestRenderer.ReactTestInstance,
  testID: string,
) =>
  root.find(
    (node) =>
      node.props.testID === testID && typeof node.props.onPress === 'function',
  );

let renderer: ReactTestRenderer.ReactTestRenderer | undefined;

// VirtualizedList (used internally by FlatList) batches cell updates via a
// real setTimeout, so fake timers must be advanced inside act() to flush it.
const flushTimers = () =>
  ReactTestRenderer.act(async () => {
    await jest.advanceTimersByTimeAsync(100);
  });

const renderScreen = async () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <StoriesScreen />
        </SafeAreaProvider>
      </QueryClientProvider>,
    );
  });
  await flushTimers();

  return renderer!;
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
});

afterEach(() => {
  ReactTestRenderer.act(() => {
    renderer?.unmount();
  });
  renderer = undefined;
  jest.useRealTimers();
});

test('renders the fetched stories once loading finishes', async () => {
  const stories = [makeStory(1), makeStory(2), makeStory(3)];
  mockedFetchStoryIds.mockResolvedValue(stories.map((s) => s.id));
  mockedFetchStories.mockResolvedValue(stories);

  const view = await renderScreen();

  expect(mockedFetchStoryIds).toHaveBeenCalledWith('top', expect.anything());
  expect(findStoryItems(view.root)).toHaveLength(3);
  expect(view.root.findAllByType(ActivityIndicator)).toHaveLength(0);
});

test('shows an error banner when the initial fetch fails', async () => {
  mockedFetchStoryIds.mockRejectedValue(new Error('network down'));

  const view = await renderScreen();

  const banner = view.root.findByType(ErrorBanner);
  expect(banner.props.message).toBe('Unable to fetch stories.');
});

test('re-fetches with the newly selected feed', async () => {
  const stories = [makeStory(1)];
  mockedFetchStoryIds.mockResolvedValue(stories.map((s) => s.id));
  mockedFetchStories.mockResolvedValue(stories);

  const view = await renderScreen();
  const bestButton = findByTestID(view.root, 'feed-best');

  await ReactTestRenderer.act(async () => {
    bestButton.props.onPress();
  });
  await flushTimers();

  expect(mockedFetchStoryIds).toHaveBeenLastCalledWith('best', expect.anything());
});

test('renders an empty state when the feed has no stories', async () => {
  mockedFetchStoryIds.mockResolvedValue([]);
  mockedFetchStories.mockResolvedValue([]);

  const view = await renderScreen();

  const texts = view.root.findAllByType(Text).map((node) => node.props.children);
  expect(texts).toContain('No stories to show.');
  expect(findStoryItems(view.root)).toHaveLength(0);
});

test('renders "No more stories" once every id has been fetched', async () => {
  const stories = [makeStory(1)];
  mockedFetchStoryIds.mockResolvedValue(stories.map((s) => s.id));
  mockedFetchStories.mockResolvedValue(stories);

  const view = await renderScreen();
  const list = view.root.findByType(FlatList);

  await ReactTestRenderer.act(async () => {
    await list.props.onEndReached();
  });
  await flushTimers();

  const texts = view.root.findAllByType(Text).map((node) => node.props.children);
  expect(texts).toContain('No more stories');
});
