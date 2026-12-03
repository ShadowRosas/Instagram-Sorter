import { readFileSync } from 'node:fs';
import { beforeEach, expect, it } from 'vitest';
import { findReelGrid, readReels } from '../src/services/instagram.service';

const fixture = readFileSync('tests/fixtures/profile-reels.simulated.html', 'utf8');
const progressive = readFileSync('tests/fixtures/progressive.simulated.html', 'utf8');

beforeEach(() => {
  document.documentElement.lang = 'en-US';
  document.body.innerHTML = new DOMParser().parseFromString(fixture, 'text/html').body.innerHTML;
});

it('acota la detección a la cuadrícula y conserva etiquetas, cero, N/D y aproximación', () => {
  const layout = findReelGrid(document, 'example')!;
  expect(layout.grid?.id).toBe('native-grid');
  const reels = readReels(layout.links, 'example');
  expect(reels.map((reel) => [reel.id, reel.views, reel.likes, reel.comments])).toEqual([
    ['A001', 1200, 0, null], ['B002', 20, 500, 0], ['C003', null, null, 4], ['D004', 20, 500, 12],
  ]);
  expect(reels[0]).toMatchObject({
    url: 'https://www.instagram.com/reel/A001/',
    thumbnailUrl: 'https://www.instagram.com/fixture.svg',
    approximate: { views: true },
  });
});

it('reconoce tarjetas nuevas y detecta etiquetas en español', () => {
  document.querySelector('#native-grid')!.insertAdjacentHTML('beforeend', progressive);
  const layout = findReelGrid(document, 'example')!;
  expect(readReels(layout.links, 'example').at(-1)).toMatchObject({ id: 'E005', views: 50, likes: 2 });
});

it('descarta cifras incompatibles, miniaturas de terceros y elementos de diálogos', () => {
  const link = document.querySelector('a[href^="/reel/C003"]')!;
  link.querySelector('img')!.src = 'https://example.org/third-party.png';
  link.insertAdjacentHTML('beforeend', '<span>25 views</span><span>30 views</span>');
  document.querySelector('main')!.insertAdjacentHTML('beforeend',
    '<div role="dialog"><article><a href="/reel/overlay/"><img src="/fixture.svg"></a></article></div>');
  const layout = findReelGrid(document, 'example')!;
  const reels = readReels(layout.links, 'example');
  expect(reels).toHaveLength(4);
  expect(reels.find((reel) => reel.id === 'C003')).toMatchObject({ views: null, thumbnailUrl: null });
});

it('distingue una cuadrícula vacía de un área principal ausente', () => {
  document.querySelector('#native-grid')!.replaceChildren();
  expect(findReelGrid(document, 'example')).toMatchObject({ grid: null, links: [] });
  document.body.replaceChildren();
  expect(findReelGrid(document, 'example')).toBeNull();
});
