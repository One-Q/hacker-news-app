/**
 * @format
 */

import React from 'react';
import { ActivityIndicator, FlatList, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ReactTestRenderer from 'react-test-renderer';

import ErrorBanner from '../components/ErrorBanner';
import StoryItem from '../components/StoryItem';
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

// react-native's Pressable is wrapped in React.memo, so its exported
// reference doesn't match the inner component type in the render tree.
const isPressable = (node: ReactTestRenderer.ReactTestInstance) =>
  typeof node.type === 'function' && node.type.name === 'Pressable';

let renderer: ReactTestRenderer.ReactTestRenderer | undefined;

// VirtualizedList (used internally by FlatList) batches cell updates via a
// real setTimeout, so fake timers must be advanced inside act() to flush it.
const flushTimers = () =>
  ReactTestRenderer.act(async () => {
    await jest.advanceTimersByTimeAsync(100);
  });

const renderScreen = async () => {
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <SafeAreaProvider>
        <StoriesScreen />
      </SafeAreaProvider>,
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
  expect(view.root.findAllByType(StoryItem)).toHaveLength(3);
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
  const bestButton = view.root.findAll(isPressable)[2];

  await ReactTestRenderer.act(async () => {
    bestButton.props.onPress();
  });
  await flushTimers();

  expect(mockedFetchStoryIds).toHaveBeenLastCalledWith('best', expect.anything());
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
