import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Feed } from '../types/story';

type Props = {
  selectedFeed: Feed;
  onFeedChange: (feed: Feed) => void;
};

const feeds: Feed[] = ['top', 'new', 'best'];

const FeedSelector = ({selectedFeed, onFeedChange}: Props) => {
  return (
    <View style={styles.container}>
      {feeds.map((feed) => {
        const isSelected = feed === selectedFeed;

        return (
          <Pressable
            key={feed}
            testID={`feed-${feed}`}
            onPress={() => onFeedChange(feed)}
            style={[
              styles.button,
              isSelected && styles.selectedButton,
            ]}
          >
            <Text
              style={[
                styles.text,
                isSelected && styles.selectedText,
              ]}
            >
              {feed.toUpperCase()}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ccc',
  },
  selectedButton: {
    backgroundColor: '#000',
    borderColor: '#000',
  },
  text: {
    fontWeight: '500',
  },
  selectedText: {
    color: '#fff',
  },
});

export default FeedSelector;