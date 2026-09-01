/**
 * @format
 */

import { formatRelativeTime } from '../utils/time';

describe('formatRelativeTime', () => {
  const now = new Date('2026-09-01T12:00:00Z').getTime();

  beforeEach(() => {
    jest.spyOn(Date, 'now').mockReturnValue(now);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const secondsAgo = (seconds: number) => (now - seconds * 1000) / 1000;

  it('returns "just now" for timestamps less than a minute old', () => {
    expect(formatRelativeTime(secondsAgo(30))).toBe('just now');
  });

  it('returns singular minute', () => {
    expect(formatRelativeTime(secondsAgo(60))).toBe('1 minute ago');
  });

  it('returns plural minutes', () => {
    expect(formatRelativeTime(secondsAgo(60 * 5))).toBe('5 minutes ago');
  });

  it('returns singular hour', () => {
    expect(formatRelativeTime(secondsAgo(60 * 60))).toBe('1 hour ago');
  });

  it('returns plural hours', () => {
    expect(formatRelativeTime(secondsAgo(60 * 60 * 5))).toBe('5 hours ago');
  });

  it('returns singular day', () => {
    expect(formatRelativeTime(secondsAgo(60 * 60 * 24))).toBe('1 day ago');
  });

  it('returns plural days', () => {
    expect(formatRelativeTime(secondsAgo(60 * 60 * 24 * 5))).toBe('5 days ago');
  });

  it('returns plural months for anything 30 days or older', () => {
    expect(formatRelativeTime(secondsAgo(60 * 60 * 24 * 60))).toBe('2 months ago');
  });
});
