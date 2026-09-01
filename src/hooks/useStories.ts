import { useCallback, useEffect, useRef, useState } from 'react';

import { STORIES_PER_PAGE } from '../constants/paginations';
import { fetchStories, fetchStoryIds } from '../services/hackerNewsApi';
import { Feed, Story } from '../types/story';

type FeedCacheEntry = {
  storyIds: number[];
  stories: Story[];
  page: number;
  hasMore: boolean;
};

export type UseStoriesResult = {
  stories: Story[];
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  hasMore: boolean;
  refreshing: boolean;
  loadMore: () => Promise<void>;
  refresh: () => Promise<void>;
};

export const useStories = (feed: Feed): UseStoriesResult => {
  const [storyIds, setStoryIds] = useState<number[]>([]);
  const [stories, setStories] = useState<Story[]>([]);

  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const [page, setPage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const abortController = useRef<AbortController | null>(null);
  const errorTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const feedCache = useRef<Partial<Record<Feed, FeedCacheEntry>>>({});

  const showError = (message: string) => {
    setError(message);

    if (errorTimeout.current) {
      clearTimeout(errorTimeout.current);
    }

    errorTimeout.current = setTimeout(() => {
      setError(null);
    }, 3000);
  };

  const fetchAndSetFirstPage = useCallback(async (selectedFeed: Feed, signal: AbortSignal) => {
    const ids = await fetchStoryIds(selectedFeed, signal);
    const firstPageIds = ids.slice(0, STORIES_PER_PAGE);
    const firstStories = await fetchStories(firstPageIds, signal);
    const hasMoreAfterFirstPage = firstPageIds.length === STORIES_PER_PAGE;

    setStoryIds(ids);
    setStories(firstStories);
    setPage(1);
    setHasMore(hasMoreAfterFirstPage);

    feedCache.current[selectedFeed] = {
      storyIds: ids,
      stories: firstStories,
      page: 1,
      hasMore: hasMoreAfterFirstPage,
    };
  }, []);

  const loadFeed = useCallback(async (selectedFeed: Feed) => {
    abortController.current?.abort();

    const cached = feedCache.current[selectedFeed];

    if (cached) {
      setLoading(false);
      setLoadingMore(false);
      setRefreshing(false);
      setLoadMoreError(false);
      setError(null);
      setStoryIds(cached.storyIds);
      setStories(cached.stories);
      setPage(cached.page);
      setHasMore(cached.hasMore);
      return;
    }

    const controller = new AbortController();
    abortController.current = controller;

    setLoading(true);
    setStories([]);
    setStoryIds([]);
    setPage(0);
    setLoadMoreError(false);
    setHasMore(true);
    setLoadingMore(false);
    setRefreshing(false);

    try {
      await fetchAndSetFirstPage(selectedFeed, controller.signal);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }

      console.error(err);
      showError('Unable to fetch stories.');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, [fetchAndSetFirstPage]);

  useEffect(() => {
    loadFeed(feed);

    return () => {
      abortController.current?.abort();
    };
  }, [feed, loadFeed]);

  useEffect(() => {
    return () => {
      if (errorTimeout.current) {
        clearTimeout(errorTimeout.current);
      }
    };
  }, []);

  const loadMore = async () => {
    if (loading || loadingMore || loadMoreError || !hasMore) {
      return;
    }

    const start = page * STORIES_PER_PAGE;
    const end = start + STORIES_PER_PAGE;

    const nextIds = storyIds.slice(start, end);

    if (nextIds.length === 0) {
      setHasMore(false);
      return;
    }

    setLoadingMore(true);

    abortController.current?.abort();
    const controller = new AbortController();
    abortController.current = controller;

    try {
      const nextStories = await fetchStories(nextIds, controller.signal);
      const nextPage = page + 1;
      const nextHasMore = end < storyIds.length;

      setStories((currentStories) => [
        ...currentStories,
        ...nextStories,
      ]);

      setPage(nextPage);
      setHasMore(nextHasMore);

      const cached = feedCache.current[feed];

      feedCache.current[feed] = {
        storyIds,
        stories: [...(cached?.stories ?? stories), ...nextStories],
        page: nextPage,
        hasMore: nextHasMore,
      };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }

      console.error(err);
      showError('Unable to load more stories.');
      setLoadMoreError(true);
    } finally {
      if (!controller.signal.aborted) {
        setLoadingMore(false);
      }
    }
  };

  const refresh = async () => {
    setRefreshing(true);
    setLoadMoreError(false);
    setError(null);
    setHasMore(true);

    abortController.current?.abort();
    const controller = new AbortController();
    abortController.current = controller;

    try {
      await fetchAndSetFirstPage(feed, controller.signal);
    } catch (err) {
      if (
        err instanceof Error &&
        err.name === 'AbortError'
      ) {
        return;
      }

      console.error(err);
      showError('Unable to refresh stories.');
    } finally {
      if (!controller.signal.aborted) {
        setRefreshing(false);
      }
    }
  };

  return {
    stories,
    loading,
    loadingMore,
    error,
    hasMore,
    refreshing,
    loadMore,
    refresh,
  };
};
