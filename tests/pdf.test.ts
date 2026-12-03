import { expect, it } from 'vitest';
import { createReport } from '../src/services/pdf.service';
import type { Reel } from '../src/types/reel';

it('genera un PDF paginado con enlaces en orden, aproximaciones y exclusión de otros perfiles', () => {
  const reels: Reel[] = Array.from({ length: 72 }, (_, index) => ({
    id: 'Fixture' + index,
    username: 'example',
    url: 'https://www.instagram.com/reel/Fixture' + index + '/',
    thumbnailUrl: null,
    views: index === 0 ? null : index,
    likes: 0,
    comments: null,
    approximate: index === 71 ? { views: true } : {},
    originalIndex: index,
    collectedAt: '2026-12-02',
  }));
  reels.push({ ...reels[0], username: 'other', url: 'https://www.instagram.com/reel/Forbidden/' });
  const report = createReport('example', reels, { metric: 'views', direction: 'desc' }, new Date(2026, 11, 2));
  const pdf = report.doc.output();
  expect(report.filename).toBe('instagram_report_example_2026-12-02.pdf');
  expect(report.doc.getNumberOfPages()).toBeGreaterThan(1);
  expect(pdf).toContain('N/D');
  expect(pdf).toContain('~71');
  expect(pdf).toContain('cobertura parcial');
  expect(pdf).toContain('Página 1 de ' + report.doc.getNumberOfPages());
  expect(pdf.match(/\(Enlace al Reel\)/g)).toHaveLength(report.doc.getNumberOfPages());
  expect([...pdf.matchAll(/\/URI \(https:\/\/www\.instagram\.com\/reel\/Fixture(\d+)\/\)/g)]
    .map((match) => Number(match[1]))).toEqual(Array.from({ length: 72 }, (_, index) => 71 - index));
  expect(pdf).not.toContain('Forbidden');
  expect(reels[0].id).toBe('Fixture0');
});
