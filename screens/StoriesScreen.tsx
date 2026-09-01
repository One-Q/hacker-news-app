import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ErrorBanner, FeedSelector, LoadingFooter, StoryItem} from '../components';

import { useStories } from '../hooks/useStories';
import { Feed } from '../types/story';

export const StoriesScreen = () => {
  const [feed, setFeed] = useState<Feed>('top');
  const {
    stories,
    loading,
    loadingMore,
    error,
    hasMore,
    refreshing,
    loadMore,
    refresh,
  } = useStories(feed);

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
          key={feed}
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
