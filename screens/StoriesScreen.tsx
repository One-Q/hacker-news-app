import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context'

import { ErrorBanner, FeedSelector, LoadingFooter, StoryItem} from '../compponents'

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

  console.log(storyIds.length, stories.length, hasMore)

  const showError = (message: string) => {
    setError(message);

    if (errorTimeout.current) {
      clearTimeout(errorTimeout.current);
    }

    errorTimeout.current = setTimeout(() => {
      setError(null);
    }, 3000);
  };

  const loadFeed = async (selectedFeed: Feed) => {
    abortController.current?.abort();

    const controller = new AbortController();
    abortController.current = controller;

    setLoading(true);
    setStories([]);
    setStoryIds([]);
    setPage(0);
    setLoadMoreError(false);
    setHasMore(true);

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

      setStoryIds(ids);
      setStories(firstStories);
      setPage(1);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        return;
      }

      console.error(error);
      showError('Unable to fetch stories.');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadFeed(feed);

    return () => {
      abortController.current?.abort();
    };
  }, [feed]);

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

    try {
      const nextStories = await fetchStories(nextIds);

      setStories((currentStories) => [
        ...currentStories,
        ...nextStories,
      ]);

      setPage((currentPage) => currentPage + 1);
    } catch (error) {
      console.error(error);
      showError('Unable to load more stories.');
      setLoadMoreError(true)
    } finally {
      setLoadingMore(false);
    }
  };

  const refresh = async () => {
    setRefreshing(true);
    setLoadMoreError(false);
    setError(null);
    setHasMore(true);

    try {
      const ids = await fetchStoryIds(feed);

      const firstPageIds = ids.slice(
        0,
        STORIES_PER_PAGE,
      );

      const firstStories = await fetchStories(
        firstPageIds,
      );

      setStoryIds(ids);
      setStories(firstStories);
      setPage(1);
    } catch (error) {
      if (
        error instanceof Error &&
        error.name === 'AbortError'
      ) {
        return;
      }

      console.error(error);
      showError('Unable to refresh stories.');
    } finally {
      setRefreshing(false);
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
  }
});