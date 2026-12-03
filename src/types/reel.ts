export const metrics = ['views', 'likes', 'comments'] as const;

export const sortMetrics = [...metrics, 'outlier'] as const;
export type CountMetric = (typeof metrics)[number];
export type SortMetric = (typeof sortMetrics)[number];
export type SortDirection = 'asc' | 'desc';
export type SortOrder = { metric: SortMetric; direction: SortDirection };

export const metricLabels: Record<SortMetric, string> = {
  views: 'Visualizaciones',
  likes: 'Likes',
  comments: 'Comentarios',
  outlier: 'Outlier',
};

export interface MetricValue {
  value: number;
  approximate: boolean;
}

export interface Reel {
  id: string;
  username: string;
  url: string;
  thumbnailUrl: string | null;
  views: number | null;
  likes: number | null;
  comments: number | null;
  approximate: Readonly<Partial<Record<CountMetric, true>>>;
  originalIndex: number;
  collectedAt: string;
}

export type DetectedReel = Omit<Reel, 'originalIndex' | 'collectedAt'>;
