/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useStories, UseStoriesResult } from '../hooks/useStories';
import { fetchStories, fetchStoryIds } from '../services/hackerNewsApi';
import { Feed, Story } from '../types/story';

jest.mock('../services/hackerNewsApi');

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

let latest: UseStoriesResult;

// react-test-renderer has no renderHook, so this harness just runs the hook
// and stashes its return value where the test can read it.
const Harness = ({ feed }: { feed: Feed }) => {
  latest = useStories(feed);
  return null;
};

let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
let queryClient: QueryClient;

// React Query schedules its internal work (retries, batching) on a macrotask,
// so fake timers must be advanced inside act() to let queued fetches settle.
const flushTimers = () =>
  ReactTestRenderer.act(async () => {
    await jest.advanceTimersByTimeAsync(100);
  });

const renderHook = async (feed: Feed) => {
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <QueryClientProvider client={queryClient}>
        <Harness feed={feed} />
      </QueryClientProvider>,
    );
  });
  await flushTimers();
};

const rerenderHook = async (feed: Feed) => {
  await ReactTestRenderer.act(async () => {
    renderer!.update(
      <QueryClientProvider client={queryClient}>
        <Harness feed={feed} />
      </QueryClientProvider>,
    );
  });
  await flushTimers();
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

test('loads the first page for the given feed', async () => {
  const stories = [makeStory(1), makeStory(2)];
  mockedFetchStoryIds.mockResolvedValue(stories.map((s) => s.id));
  mockedFetchStories.mockResolvedValue(stories);

  await renderHook('top');

  expect(mockedFetchStoryIds).toHaveBeenCalledWith('top', expect.anything());
  expect(latest.stories).toEqual(stories);
  expect(latest.loading).toBe(false);
});

test('loadMore appends the next page and updates hasMore', async () => {
  const ids = Array.from({ length: 25 }, (_, i) => i + 1);
  const firstPage = ids.slice(0, 20).map(makeStory);
  const secondPage = ids.slice(20).map(makeStory);

  mockedFetchStoryIds.mockResolvedValue(ids);
  mockedFetchStories
    .mockResolvedValueOnce(firstPage)
    .mockResolvedValueOnce(secondPage);

  await renderHook('top');
  expect(latest.hasMore).toBe(true);
  expect(latest.stories).toHaveLength(20);

  await ReactTestRenderer.act(async () => {
    await latest.loadMore();
  });
  await flushTimers();

  expect(mockedFetchStories).toHaveBeenLastCalledWith(ids.slice(20), expect.anything());
  expect(latest.stories).toHaveLength(25);
  expect(latest.hasMore).toBe(false);
});

test('serves a previously loaded feed from cache without re-fetching', async () => {
  mockedFetchStoryIds.mockImplementation((feed) =>
    Promise.resolve(feed === 'top' ? [1] : [2]),
  );
  mockedFetchStories.mockImplementation((ids) => Promise.resolve(ids.map(makeStory)));

  await renderHook('top');
  await rerenderHook('new');
  await rerenderHook('top');

  expect(mockedFetchStoryIds).toHaveBeenCalledTimes(2);
  expect(latest.stories).toEqual([makeStory(1)]);
});

test('refresh re-fetches even when a cached entry exists', async () => {
  mockedFetchStoryIds.mockResolvedValue([1]);
  mockedFetchStories.mockResolvedValue([makeStory(1)]);

  await renderHook('top');
  expect(mockedFetchStoryIds).toHaveBeenCalledTimes(1);

  await ReactTestRenderer.act(async () => {
    await latest.refresh();
  });

  expect(mockedFetchStoryIds).toHaveBeenCalledTimes(2);
});

test('surfaces a fetch failure as an error message that clears after a delay', async () => {
  mockedFetchStoryIds.mockRejectedValue(new Error('network down'));

  await renderHook('top');
  expect(latest.error).toBe('Unable to fetch stories.');

  await ReactTestRenderer.act(async () => {
    await jest.advanceTimersByTimeAsync(3000);
  });

  expect(latest.error).toBeNull();
});
