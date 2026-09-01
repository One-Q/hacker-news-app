export const formatRelativeTime = (
  timestamp: number,
): string => {
  const difference = Date.now() - timestamp * 1000;
  const minutes = Math.floor(difference / 60_000);

  if (minutes < 1) return 'just now';

  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;

  const hours = Math.floor(minutes / 60);

  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;

  const days = Math.floor(hours / 24);

  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;

  const months = Math.floor(days / 30);

  return `${months} month${months === 1 ? '' : 's'} ago`;
};