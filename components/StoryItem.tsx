import React from 'react';
import {
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Story } from '../types/story';
import { formatRelativeTime } from '../utils/time';

type Props = {
  story: Story;
};

const StoryItem = React.memo(({ story }: Props) => {
  const handlePress = () => {
    if (story.url) {
      Linking.openURL(story.url);
    }
  };

  return (
    <View style={styles.container} testID="story-item">
      <Pressable
        testID="story-title-pressable"
        disabled={!story.url}
        onPress={handlePress}
      >
        <Text style={styles.title}>
          {story.title}
        </Text>
      </Pressable>

      <Text style={styles.metadata}>
        {story.by} · {story.score} points ·{' '}
        {story.descendants ?? 0} comments
      </Text>

      <Text style={styles.time}>
        {formatRelativeTime(story.time)}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  metadata: {
    fontSize: 13,
    marginBottom: 4,
  },
  time: {
    fontSize: 12,
  },
});

export default StoryItem;