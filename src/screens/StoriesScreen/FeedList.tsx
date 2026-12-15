import React from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';

import { ErrorBanner, LoadingFooter, StoryItem } from '../../components';
import { useStories } from '../../hooks/useStories';
import { Feed } from '../../types/story';

type Props = {
  feed: Feed;
  active: boolean;
};

// One instance per visited feed. Inactive feeds stay mounted (but hidden) so
// their scroll position and loaded pages are preserved when switching tabs.
export const FeedList = ({ feed, active }: Props) => {
  const {
    stories,
    loading,
    loadingMore,
    error,
    hasMore,
    refreshing,
    loadMore,
    refresh,
  } = useStories(feed, active);

  return (
    <View style={[styles.container, !active && styles.hidden]}>
      {error && <ErrorBanner message={error} />}

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" />
        </View>
      ) : (
        <FlatList
          data={stories}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => <StoryItem story={item} />}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          refreshing={refreshing}
          onRefresh={refresh}
          ListEmptyComponent={
            <View style={styles.message}>
              <Text>No stories to show.</Text>
            </View>
          }
          ListFooterComponent={
            loadingMore ? (
              <LoadingFooter />
            ) : !hasMore ? (
              <View style={styles.message}>
                <Text>No more stories</Text>
              </View>
            ) : undefined
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  hidden: {
    display: 'none',
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  message: {
    padding: 24,
    alignItems: 'center',
  },
});
