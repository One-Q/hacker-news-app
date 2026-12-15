import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FeedSelector } from '../../components';
import { Feed } from '../../types/story';
import { FeedList } from './FeedList';

export const StoriesScreen = () => {
  const [feed, setFeed] = useState<Feed>('top');
  const [visitedFeeds, setVisitedFeeds] = useState<Feed[]>(['top']);

  const handleFeedChange = (nextFeed: Feed) => {
    setFeed(nextFeed);
    setVisitedFeeds((current) =>
      current.includes(nextFeed) ? current : [...current, nextFeed],
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Stories</Text>
      <View style={styles.feedContainer}>
        <FeedSelector selectedFeed={feed} onFeedChange={handleFeedChange} />
      </View>

      {visitedFeeds.map((visitedFeed) => (
        <FeedList
          key={visitedFeed}
          feed={visitedFeed}
          active={visitedFeed === feed}
        />
      ))}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    paddingHorizontal: 16,
    marginTop: 8,
    marginBottom: 4,
  },
  feedContainer: {
    paddingHorizontal: 16,
    marginTop: 4,
    marginBottom: 12,
  },
});
