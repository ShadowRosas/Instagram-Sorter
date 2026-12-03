import { useMemo, useRef, useState } from 'react';
import { metricLabels, metrics, sortMetrics, type MetricValue, type Reel, type SortDirection, type SortMetric, type SortOrder } from '../types/reel';
import { formatNumber, sortReels, summarize } from '../services/sorter.service';
import { createReport } from '../services/pdf.service';
import { ReelGrid } from './ReelGrid';

export type AnalysisState = 'ready' | 'loading' | 'empty' | 'unavailable' | 'results' | 'error';

type Props = {
  state: AnalysisState;
  reels: readonly Reel[];
  username: string;
  followers: MetricValue | null;
  onAnalyze: () => void;
  isCurrent: () => boolean;
};

const status = {
  ready: 'Analiza los Reels cargados en esta pestaña.',
  loading: 'Buscando Reels en esta pestaña…',
  empty: 'Aún no se detectan Reels. Desplázate por la pestaña para cargar más.',
  unavailable: 'No se encontró el área de Reels. Comprueba que el perfil esté disponible.',
  results: 'Desplázate por Instagram para incorporar más Reels al análisis.',
  error: 'Ocurrió un error al leer la pestaña. Puedes reintentar el análisis.',
};

export function Toolbar({ state, reels, username, followers, onAnalyze, isCurrent }: Props) {
  const [metric, setMetric] = useState<SortMetric>('views');
  const [direction, setDirection] = useState<SortDirection>('desc');
  const [order, setOrder] = useState<SortOrder | null>(null);
  const [exportError, setExportError] = useState(false);
  const metricControl = useRef<HTMLSelectElement>(null);
  const displayed = useMemo(() => sortReels(reels, order, followers), [reels, order, followers]);
  const coverage = useMemo(() => summarize(reels), [reels]);
  const showOutlier = metric === 'outlier' || order?.metric === 'outlier';
  const hasFollowers = followers !== null && followers.value > 0;
  const metricCoverage = metric === 'outlier' ? (hasFollowers ? coverage.views.known : 0) : coverage[metric].known;
  const currentOrder = order
    ? metricLabels[order.metric] + ' · ' + (order.direction === 'asc' ? 'menor a mayor' : 'mayor a menor')
    : 'Orden original de detección';

  function exportPdf() {
    if (!isCurrent() || !displayed.length) return;
    try {
      setExportError(false);
      const snapshot = displayed.map((reel) => ({ ...reel, approximate: { ...reel.approximate } }));
      const { doc, filename } = createReport(username, snapshot, order, undefined, followers);
      doc.save(filename);
    } catch {
      setExportError(true);
    }
  }

  const canAnalyze = state === 'ready' || state === 'error';
  return (
    <section className="panel" aria-labelledby="sorter-title">
      <h2 id="sorter-title">Instagram Sorter V1</h2>
      <div className="controls">
        {canAnalyze && <button className="primary" type="button" onClick={() => {
          if (!isCurrent()) return;
          onAnalyze();
          metricControl.current?.focus();
        }}>{state === 'error' ? 'Reintentar análisis' : 'Analizar Reels'}</button>}
        <label>Métrica
          <select ref={metricControl} value={metric} onChange={(event) => setMetric(event.target.value as SortMetric)}>
            {sortMetrics.map((key) => <option key={key} value={key}>{metricLabels[key]}</option>)}
          </select>
        </label>
        <label>Dirección
          <select value={direction} onChange={(event) => setDirection(event.target.value as SortDirection)}>
            <option value="desc">Mayor a menor</option>
            <option value="asc">Menor a mayor</option>
          </select>
        </label>
        <button className="primary" type="button" disabled={!reels.length || (metric === 'outlier' && !metricCoverage)} onClick={() => {
          if (isCurrent()) setOrder({ metric, direction });
        }}>Ordenar</button>
        <button type="button" disabled={!order} onClick={() => {
          if (isCurrent()) setOrder(null);
        }}>Restaurar</button>
        <button className="export" type="button" disabled={!reels.length} onClick={exportPdf}>Exportar PDF</button>
      </div>
      <div className="status" role="status" aria-atomic="true">
        <p>{status[state]}</p>
        <p className="coverage">
          <strong>Reels detectados: {reels.length}</strong>
          {metrics.map((key) => <span key={key}>{metricLabels[key]}: {coverage[key].known}/{reels.length}</span>)}
        </p>
        {showOutlier && <p>Outlier = visualizaciones ÷ seguidores. Seguidores del perfil: {
          followers ? (followers.approximate ? '~' : '') + formatNumber.format(followers.value) : 'N/D'}.</p>}
        {showOutlier && reels.length > 0 && !hasFollowers &&
          <p>Para calcular el Outlier hace falta una cifra de seguidores mayor que cero.</p>}
        {reels.length > 0 && metricCoverage === 0 && (metric !== 'outlier' || hasFollowers) &&
          <p>{metricLabels[metric]}: N/D en todos los Reels detectados.</p>}
        {reels.length > 0 && (metric === 'likes' || metric === 'comments') && metricCoverage < reels.length &&
          <p>Pasa el cursor sobre las tarjetas de Instagram, debajo de los resultados, hasta que aparezcan el corazón y el globo de comentarios. Las cifras se guardan en el análisis.</p>}
        {reels.length > 0 && metrics.some((key) => coverage[key].known < reels.length) &&
          <p>N/D indica que aún no hay una cifra disponible para esa tarjeta.</p>}
        {((showOutlier && followers?.approximate) || metrics.some((key) => coverage[key].approximate)) &&
          <p>El símbolo ~ indica un valor aproximado.</p>}
        {reels.length > 0 && <p className="order">{currentOrder}</p>}
      </div>
      {exportError && <p role="alert">No se pudo generar el PDF. Intenta exportarlo de nuevo.</p>}
      {reels.length > 0 && <ReelGrid reels={displayed} showOutlier={showOutlier} followers={followers} />}
    </section>
  );
}
