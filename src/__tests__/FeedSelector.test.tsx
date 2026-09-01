/**
 * @format
 */

import React from 'react';
import { Text } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';

import FeedSelector from '../components/FeedSelector';

// findAllByProps matches both the composite Pressable and the host node it
// renders (both receive testID); only the composite exposes onPress, so
// pick that one.
const findByTestID = (
  root: ReactTestRenderer.ReactTestInstance,
  testID: string,
) =>
  root.find(
    (node) =>
      node.props.testID === testID && typeof node.props.onPress === 'function',
  );

test('renders a button for each feed', () => {
  let renderer: ReactTestRenderer.ReactTestRenderer;

  ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(
      <FeedSelector selectedFeed="top" onFeedChange={() => {}} />,
    );
  });

  const labels = renderer!.root
    .findAllByType(Text)
    .map((node) => node.props.children);

  expect(labels).toEqual(['TOP', 'NEW', 'BEST']);
});

test('calls onFeedChange with the pressed feed', () => {
  const onFeedChange = jest.fn();
  let renderer: ReactTestRenderer.ReactTestRenderer;

  ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(
      <FeedSelector selectedFeed="top" onFeedChange={onFeedChange} />,
    );
  });

  const bestButton = findByTestID(renderer!.root, 'feed-best');
  ReactTestRenderer.act(() => {
    bestButton.props.onPress();
  });

  expect(onFeedChange).toHaveBeenCalledWith('best');
});
