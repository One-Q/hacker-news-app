export type Feed = 'top' | 'new' | 'best';

export type Story = {
  id: number;
  type: 'story';
  by: string;
  time: number;
  title: string;
  url?: string;
  score: number;
  descendants?: number;
};