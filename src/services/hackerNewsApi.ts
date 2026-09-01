import { Feed, Story } from '../types/story';

const BASE_URL = 'https://hacker-news.firebaseio.com/v0';

export const fetchStoryIds = async (feed: Feed, signal?: AbortSignal): Promise<number[]> => {
  const response = await fetch(`${BASE_URL}/${feed}stories.json`, { signal });
  return response.json();
};

export const fetchStory = async (id: number, signal?: AbortSignal): Promise<Story | null> => {
  const response = await fetch(`${BASE_URL}/item/${id}.json`, { signal });
  return response.json();
};

export const fetchStories = async (ids: number[], signal?: AbortSignal): Promise<Story[]> => {
  const results = await Promise.all(
    ids.map((id) =>
      fetchStory(id, signal).catch((error) => {
        if (error instanceof Error && error.name === 'AbortError') {
          throw error;
        }

        return null;
      }),
    ),
  );

  return results.filter(
    (story): story is Story => story !== null && story.type === 'story',
  );
};