import { useEffect, useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { STORIES_PER_PAGE } from '../constants/paginations';
import { fetchStories, fetchStoryIds } from '../services/hackerNewsApi';
import { Feed, Story } from '../types/story';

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

const POLL_INTERVAL = 5000;

export const useStories = (feed: Feed, active = true): UseStoriesResult => {
  const storyIdsQuery = useQuery({
    queryKey: ['storyIds', feed],
    queryFn: ({ signal }) => fetchStoryIds(feed, signal),
    staleTime: POLL_INTERVAL,
    refetchInterval: active ? POLL_INTERVAL : false,
  });

  const storyIds = storyIdsQuery.data ?? [];

  const storiesQuery = useInfiniteQuery({
    queryKey: ['stories', feed],
    queryFn: ({ pageParam, signal }) => {
      const start = pageParam * STORIES_PER_PAGE;
      const end = start + STORIES_PER_PAGE;
      return fetchStories(storyIds.slice(start, end), signal);
    },
    initialPageParam: 0,
    getNextPageParam: (_lastPage, _allPages, lastPageParam) => {
      const nextPageParam = lastPageParam + 1;
      return nextPageParam * STORIES_PER_PAGE < storyIds.length ? nextPageParam : undefined;
    },
    enabled: storyIds.length > 0,
    staleTime: POLL_INTERVAL,
  });

  const [error, setError] = useState<string | null>(null);
  // Only true for user-initiated pull-to-refresh, not background polling/refetches.
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let message: string | null = null;

    if (storiesQuery.isFetchNextPageError) {
      message = 'Unable to load more stories.';
    } else if (storyIdsQuery.isLoadingError || storiesQuery.isLoadingError) {
      message = 'Unable to fetch stories.';
    } else if (storyIdsQuery.isRefetchError || storiesQuery.isRefetchError) {
      message = 'Unable to refresh stories.';
    }

    if (!message) {
      return;
    }

    setError(message);
    const timeout = setTimeout(() => setError(null), 3000);

    return () => clearTimeout(timeout);
  }, [
    storiesQuery.isFetchNextPageError,
    storyIdsQuery.isLoadingError,
    storiesQuery.isLoadingError,
    storyIdsQuery.isRefetchError,
    storiesQuery.isRefetchError,
  ]);

  const stories = storiesQuery.data?.pages.flat() ?? [];

  const loadMore = async () => {
    if (storiesQuery.isFetching || !storiesQuery.hasNextPage) {
      return;
    }

    await storiesQuery.fetchNextPage();
  };

  const refresh = async () => {
    setRefreshing(true);

    try {
      await Promise.all([storyIdsQuery.refetch(), storiesQuery.refetch()]);
    } finally {
      setRefreshing(false);
    }
  };

  return {
    stories,
    loading: storyIdsQuery.isLoading || storiesQuery.isLoading,
    loadingMore: storiesQuery.isFetchingNextPage,
    error,
    hasMore: storiesQuery.hasNextPage ?? false,
    refreshing,
    loadMore,
    refresh,
  };
};
