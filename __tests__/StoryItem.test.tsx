/**
 * @format
 */

import React from 'react';
import { Linking, Text } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';

import StoryItem from '../components/StoryItem';
import { Story } from '../types/story';

// Pressable's composite element and the host node it renders both receive
// testID; only the composite exposes onPress, so pick that one.
const findByTestID = (
  root: ReactTestRenderer.ReactTestInstance,
  testID: string,
) =>
  root.find(
    (node) =>
      node.props.testID === testID && typeof node.props.onPress === 'function',
  );

const baseStory: Story = {
  id: 1,
  type: 'story',
  by: 'pg',
  time: 1_700_000_000,
  title: 'A great story',
  score: 42,
  descendants: 7,
};

test('renders title and metadata', () => {
  let renderer: ReactTestRenderer.ReactTestRenderer;

  ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<StoryItem story={baseStory} />);
  });

  const texts = renderer!.root.findAllByType(Text).map((node) => node.props.children);

  expect(texts[0]).toBe('A great story');
  expect(texts[1]).toEqual(['pg', ' · ', 42, ' points ·', ' ', 7, ' comments']);
});

test('defaults comment count to 0 when descendants is missing', () => {
  const story = { ...baseStory, descendants: undefined };
  let renderer: ReactTestRenderer.ReactTestRenderer;

  ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<StoryItem story={story} />);
  });

  const metadata = renderer!.root.findAllByType(Text)[1].props.children;
  expect(metadata).toEqual(['pg', ' · ', 42, ' points ·', ' ', 0, ' comments']);
});

test('opens the story url when pressed', () => {
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue();
  const story = { ...baseStory, url: 'https://example.com' };
  let renderer: ReactTestRenderer.ReactTestRenderer;

  ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<StoryItem story={story} />);
  });

  const pressable = findByTestID(renderer!.root, 'story-title-pressable');
  expect(pressable.props.disabled).toBe(false);

  ReactTestRenderer.act(() => {
    pressable.props.onPress();
  });

  expect(openURL).toHaveBeenCalledWith('https://example.com');
});

test('disables the pressable when the story has no url', () => {
  let renderer: ReactTestRenderer.ReactTestRenderer;

  ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<StoryItem story={baseStory} />);
  });

  const pressable = findByTestID(renderer!.root, 'story-title-pressable');
  expect(pressable.props.disabled).toBe(true);
});
