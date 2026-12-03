import { jsPDF } from 'jspdf';
import { autoTable } from 'jspdf-autotable';
import { instagramOrigin } from '../content/navigation';
import { metricLabels, metrics, type CountMetric, type MetricValue, type Reel, type SortOrder } from '../types/reel';
import { formatNumber, formatOutlier, sortReels, summarize } from './sorter.service';

function metricText(reel: Reel, metric: CountMetric) {
  const value = reel[metric];
  if (value === null) return 'N/D';
  return (reel.approximate[metric] ? '~' : '') + formatNumber.format(value);
}

function localDate(date: Date) {
  const fields = [date.getFullYear(), date.getMonth() + 1, date.getDate()];
  return fields.map((value) => String(value).padStart(2, '0')).join('-');
}

export function createReport(username: string, source: readonly Reel[], order: SortOrder | null,
  date = new Date(), followers: MetricValue | null = null) {
  const reels = sortReels(source.filter((reel) => reel.username === username), order, followers);
  const showOutlier = order?.metric === 'outlier';
  const linkColumn = showOutlier ? 5 : 4;
  const doc = new jsPDF({ putOnlyUsedFonts: true });
  const summary = summarize(reels);
  const profileUrl = instagramOrigin + '/' + username + '/';
  const ordering = order
    ? metricLabels[order.metric] + ' · ' + (order.direction === 'asc' ? 'menor a mayor' : 'mayor a menor')
    : 'Orden original de detección';
  doc.setProperties({ title: 'Instagram Sorter — Reporte de rendimiento' });
  doc.setFont('helvetica', 'bold').setFontSize(17);
  doc.text('Instagram Sorter — Reporte de rendimiento', 15, 19);
  doc.setFont('helvetica', 'normal').setFontSize(10);
  doc.text('@' + username, 15, 28);
  doc.setTextColor(0, 60, 139);
  doc.textWithLink(profileUrl, 15, 34, { url: profileUrl });
  doc.setTextColor(25);
  doc.text('Generado: ' + new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'short', timeStyle: 'long', hour12: false,
  }).format(date), 15, 42);
  doc.text('Orden: ' + ordering, 15, 48);
  doc.text('Reels analizados: ' + reels.length, 15, 54);

  metrics.forEach((metric, index) => {
    const { known, total, approximate } = summary[metric];
    const totalText = known ? (approximate ? '~' : '') + formatNumber.format(total) : 'N/D';
    const partial = known < reels.length ? ' · cobertura parcial' : '';
    const estimate = approximate ? ' · aproximado' : '';
    doc.text(metricLabels[metric] + ': ' + known + '/' + reels.length + ' · total conocido ' +
      totalText + partial + estimate, 15, 62 + index * 5);
  });
  doc.setFontSize(9);
  doc.text([
    'El reporte cubre los Reels detectados. El perfil puede contener más Reels.',
    'N/D: sin dato disponible. ~: valor aproximado por abreviatura.',
  ], 15, 80);
  if (showOutlier) {
    const totalFollowers = followers ? (followers.approximate ? '~' : '') + formatNumber.format(followers.value) : 'N/D';
    doc.text('Outlier = visualizaciones / seguidores. Seguidores del perfil: ' + totalFollowers, 15, 89);
  }

  autoTable(doc, {
    startY: showOutlier ? 96 : 91,
    margin: { top: 15, bottom: 18, left: 15, right: 15 },
    showHead: 'everyPage',
    rowPageBreak: 'avoid',
    head: [['Pos.', 'Visualizaciones', 'Likes', 'Comentarios', ...(showOutlier ? ['Outlier'] : []), 'Enlace al Reel']],
    body: reels.map((reel, index) => [
      index + 1, ...metrics.map((metric) => metricText(reel, metric)),
      ...(showOutlier ? [formatOutlier(reel, followers)] : []), reel.url,
    ]),
    styles: { font: 'helvetica', fontSize: 9, cellPadding: 2.25 },
    headStyles: { fillColor: [34, 43, 58], textColor: 255 },
    columnStyles: {
      0: { cellWidth: 11, halign: 'right' },
      1: { cellWidth: 32, halign: 'right' },
      2: { cellWidth: 24, halign: 'right' },
      3: { cellWidth: 28, halign: 'right' },
      ...(showOutlier ? { 4: { cellWidth: 20, halign: 'right' } } : {}),
      [linkColumn]: { cellWidth: 'auto', textColor: [0, 60, 139] },
    },
    didDrawCell({ section, row, column, cell }) {
      if (section === 'body' && column.index === linkColumn) {
        doc.link(cell.x, cell.y, cell.width, cell.height, { url: reels[row.index].url });
      }
    },
  });

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page).setFont('helvetica', 'normal').setFontSize(9).setTextColor(60);
    doc.text('Página ' + page + ' de ' + pages, 195, 287, { align: 'right' });
  }

  return { doc, filename: 'instagram_report_' + username + '_' + localDate(date) + '.pdf' };
}
