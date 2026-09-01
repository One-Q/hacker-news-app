/**
 * @format
 */

import React from 'react';
import { Text } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';

import FeedSelector from '../components/FeedSelector';

// react-native's Pressable is wrapped in React.memo, so its exported
// reference doesn't match the inner component type in the render tree.
const isPressable = (node: ReactTestRenderer.ReactTestInstance) =>
  typeof node.type === 'function' && node.type.name === 'Pressable';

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

  const buttons = renderer!.root.findAll(isPressable);
  ReactTestRenderer.act(() => {
    buttons[2].props.onPress();
  });

  expect(onFeedChange).toHaveBeenCalledWith('best');
});
