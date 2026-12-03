import { describe, expect, it } from 'vitest';
import { instagramOrigin, profileReelsUsername } from '../src/content/navigation';
import { sortReels, summarize } from '../src/services/sorter.service';
import { ReelStore } from '../src/store/reel.store';
import { metrics, type DetectedReel } from '../src/types/reel';
import { parseNumber } from '../src/utils/parseNumber';

const reel = (id: string, value: number | null, extras: Partial<DetectedReel> = {}): DetectedReel => ({
  id, username: 'example', url: instagramOrigin + '/reel/' + id + '/', thumbnailUrl: null,
  views: value, likes: value, comments: value, approximate: {}, ...extras,
});

describe('parseNumber', () => {
  it.each([
    ['1,200', 'en-US', 1200, false],
    ['1.2K', 'en-US', 1200, true],
    ['1.5M', 'en-US', 1500000, true],
    ['12 mil', 'es-MX', 12000, true],
    ['1,5 M', 'es-ES', 1500000, true],
    ['1.200', 'es-ES', 1200, false],
    ['1\u202f200', undefined, 1200, false],
    ['1,5 M', undefined, 1500000, true],
    ['0', 'es-MX', 0, false],
  ])('convierte %s (%s)', (raw, locale, value, approximate) => {
    expect(parseNumber(raw, locale)).toEqual({ value, approximate });
  });

  it.each(['', '1,200', '1.200', '1,200 M', 'N/D', '-1', '2 clicks', '99,99,9', '9007199254740992'])(
    'descarta un valor desconocido, ambiguo o inválido: %s', (raw) => {
      expect(parseNumber(raw)).toBeNull();
    },
  );
});

describe('navegación', () => {
  it.each(['/example/reels', '/ExAmPlE/reels/?tab=grid#start'])('acepta %s', (path) => {
    expect(profileReelsUsername(new URL(path, instagramOrigin))).toBe('example');
  });

  it.each(['/reels/', '/explore/reels/', '/example/', '/example/reels/reel/', '/reel/Abc/', '//example.org/u/reels/'])(
    'excluye %s', (path) => {
      expect(profileReelsUsername(new URL(path, instagramOrigin))).toBeNull();
    },
  );
});

describe('ordenamiento y estado', () => {
  it.each(metrics)('ordena %s en ambos sentidos, con nulos al final y empates estables', (metric) => {
    const store = new ReelStore('example');
    store.add([reel('missing', null), reel('zero', 0), reel('first', 28), reel('second', 28)]);
    const ids = (direction: 'asc' | 'desc') => sortReels(store.snapshot(), { metric, direction }).map(({ id }) => id);
    expect(ids('asc')).toEqual(['zero', 'first', 'second', 'missing']);
    expect(ids('desc')).toEqual(['first', 'second', 'zero', 'missing']);
  });

  it('deduplica, conserva datos exactos y restaura por detección al incorporar novedades', () => {
    const store = new ReelStore('example');
    store.add([reel('A', 5000, { approximate: { views: true } }), reel('B', 0)]);
    store.add([reel('A', 5200), reel('C', null), reel('A', 5000, { approximate: { views: true } })]);
    store.add([reel('other', 40, { username: 'another' }), reel('B', null)]);
    const asc = sortReels(store.snapshot(), { metric: 'views', direction: 'asc' });
    expect(asc.map(({ id }) => id)).toEqual(['B', 'A', 'C']);
    expect(sortReels(asc, null).map(({ id }) => id)).toEqual(['A', 'B', 'C']);
    expect(summarize(asc).views).toEqual({ known: 2, total: 5200n, approximate: false });
  });
});
