import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ErrorBanner, FeedSelector, LoadingFooter, StoryItem} from '../components';

import { STORIES_PER_PAGE } from '../constants/paginations';
import {
  fetchStories,
  fetchStoryIds,
} from '../services/hackerNewsApi';
import { Feed, Story } from '../types/story';

export const StoriesScreen = () => {
  const [feed, setFeed] = useState<Feed>('top');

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

  type FeedCacheEntry = {
    storyIds: number[];
    stories: Story[];
    page: number;
    hasMore: boolean;
  };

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
      const ids = await fetchStoryIds(
        selectedFeed,
        controller.signal,
      );

      const firstPageIds = ids.slice(
        0,
        STORIES_PER_PAGE,
      );

      const firstStories = await fetchStories(
        firstPageIds,
        controller.signal,
      );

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
  }, []);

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
      const ids = await fetchStoryIds(feed, controller.signal);

      const firstPageIds = ids.slice(
        0,
        STORIES_PER_PAGE,
      );

      const firstStories = await fetchStories(
        firstPageIds,
        controller.signal,
      );

      const hasMoreAfterFirstPage = firstPageIds.length === STORIES_PER_PAGE;

      setStoryIds(ids);
      setStories(firstStories);
      setPage(1);
      setHasMore(hasMoreAfterFirstPage);

      feedCache.current[feed] = {
        storyIds: ids,
        stories: firstStories,
        page: 1,
        hasMore: hasMoreAfterFirstPage,
      };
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

  return (
    <SafeAreaView style={styles.container}>
      {error && <ErrorBanner message={error} />}
      <Text style={styles.title}>Stories</Text>
      <View style={styles.feedContainer}>
        <FeedSelector
          selectedFeed={feed}
          onFeedChange={setFeed}
        />
      </View>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" />
        </View>
      ) : (
        <FlatList
          data={stories}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <StoryItem story={item} />
          )}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          refreshing={refreshing}
          onRefresh={refresh}
          ListEmptyComponent={
            <View style={styles.emptyMessage}>
              <Text>No stories to show.</Text>
            </View>
          }
          ListFooterComponent={
            loadingMore ? (
              <LoadingFooter />
            ) : !hasMore ? (
              <View style={styles.endMessage}>
                <Text>No more stories</Text>
              </View>
            ) : undefined
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    paddingHorizontal: 16,
    marginTop: 8,
    marginBottom: 4
  },
  feedContainer: {
    paddingHorizontal: 16,
    marginTop: 4,
    marginBottom: 12
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  endMessage: {
    padding: 24,
    alignItems: 'center'
  },
  emptyMessage: {
    padding: 24,
    alignItems: 'center'
  }
});