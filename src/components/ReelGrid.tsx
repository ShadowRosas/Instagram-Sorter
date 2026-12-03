import { metricLabels, metrics, type MetricValue, type Reel } from '../types/reel';
import { formatNumber, formatOutlier } from '../services/sorter.service';

export function ReelGrid({ reels, showOutlier, followers }: {
  reels: readonly Reel[];
  showOutlier: boolean;
  followers: MetricValue | null;
}) {
  return (
    <ol className="results" aria-label="Reels en el orden aplicado" tabIndex={0}>
      {reels.map((reel) => (
        <li key={reel.id}>
          <a className="reel-link" href={reel.url}>
            {reel.thumbnailUrl
              ? <img src={reel.thumbnailUrl} alt="" loading="lazy" referrerPolicy="no-referrer" />
              : <span className="placeholder" aria-hidden="true">▶</span>}
            <span>Abrir Reel {reel.id}</span>
          </a>
          <dl>
            {showOutlier && <div><dt>Outlier</dt><dd>{formatOutlier(reel, followers)}</dd></div>}
            {metrics.map((metric) => (
              <div key={metric}>
                <dt>{metricLabels[metric]}</dt>
                <dd>{reel[metric] === null ? 'N/D' :
                  (reel.approximate[metric] ? '~' : '') + formatNumber.format(reel[metric])}</dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ol>
  );
}
