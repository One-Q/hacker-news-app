/**
 * @format
 */

import React from 'react';
import { ActivityIndicator } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';

import LoadingFooter from '../components/LoadingFooter';

test('renders an activity indicator', () => {
  let renderer: ReactTestRenderer.ReactTestRenderer;

  ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<LoadingFooter />);
  });

  expect(renderer!.root.findAllByType(ActivityIndicator)).toHaveLength(1);
});
