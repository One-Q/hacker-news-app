/**
 * @format
 */

import {
  fetchStories,
  fetchStory,
  fetchStoryIds,
} from '../services/hackerNewsApi';

const jsonResponse = (body: unknown) => ({
  json: async () => body,
}) as Response;

describe('fetchStoryIds', () => {
  it('requests the given feed and returns the parsed ids', async () => {
    const fetchMock = jest.fn().mockResolvedValue(jsonResponse([1, 2, 3]));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const ids = await fetchStoryIds('top');

    expect(fetchMock).toHaveBeenCalledWith(
      'https://hacker-news.firebaseio.com/v0/topstories.json',
      { signal: undefined },
    );
    expect(ids).toEqual([1, 2, 3]);
  });
});

describe('fetchStory', () => {
  it('requests the item by id and returns the parsed story', async () => {
    const story = { id: 42, type: 'story', by: 'pg', time: 1, title: 't', score: 1 };
    const fetchMock = jest.fn().mockResolvedValue(jsonResponse(story));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await fetchStory(42);

    expect(fetchMock).toHaveBeenCalledWith(
      'https://hacker-news.firebaseio.com/v0/item/42.json',
      { signal: undefined },
    );
    expect(result).toEqual(story);
  });
});

describe('fetchStories', () => {
  it('fetches every id in parallel and filters out missing stories', async () => {
    const storyOne = { id: 1, type: 'story', by: 'a', time: 1, title: 'one', score: 1 };
    const storyThree = { id: 3, type: 'story', by: 'c', time: 3, title: 'three', score: 3 };

    const fetchMock = jest.fn().mockImplementation((url: string) => {
      if (url.endsWith('/item/1.json')) return Promise.resolve(jsonResponse(storyOne));
      if (url.endsWith('/item/2.json')) return Promise.resolve(jsonResponse(null));
      if (url.endsWith('/item/3.json')) return Promise.resolve(jsonResponse(storyThree));
      throw new Error(`unexpected url: ${url}`);
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const stories = await fetchStories([1, 2, 3]);

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(stories).toEqual([storyOne, storyThree]);
  });

  it('filters out non-story items such as jobs', async () => {
    const storyOne = { id: 1, type: 'story', by: 'a', time: 1, title: 'one', score: 1 };
    const jobTwo = { id: 2, type: 'job', by: 'b', time: 2, title: 'we are hiring', score: 0 };

    const fetchMock = jest.fn().mockImplementation((url: string) => {
      if (url.endsWith('/item/1.json')) return Promise.resolve(jsonResponse(storyOne));
      if (url.endsWith('/item/2.json')) return Promise.resolve(jsonResponse(jobTwo));
      throw new Error(`unexpected url: ${url}`);
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const stories = await fetchStories([1, 2]);

    expect(stories).toEqual([storyOne]);
  });
});
