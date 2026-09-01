/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';

import ErrorBanner from '../components/ErrorBanner';

test('renders the provided message', () => {
  let renderer: ReactTestRenderer.ReactTestRenderer;

  ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(
      <ErrorBanner message="Unable to fetch stories." />,
    );
  });

  const text = renderer!.root.findByProps({ children: 'Unable to fetch stories.' });
  expect(text).toBeTruthy();
});
