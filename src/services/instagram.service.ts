import { instagramOrigin } from '../content/navigation';
import { metrics, type CountMetric, type DetectedReel, type MetricValue } from '../types/reel';
import { parseNumber } from '../utils/parseNumber';

const viewsIcon = '[ií]cono de n[uú]mero de reproducciones|play count icon';
const viewsIconLabel = new RegExp('^(?:' + viewsIcon + ')$', 'iu');
const metricNames = {
  views: 'views?|visualizaci[oó]n(?:es)?|vistas?|reproducci[oó]n(?:es)?|plays?|' + viewsIcon,
  likes: 'likes?|me gusta',
  comments: 'comments?|comentarios?',
};

const numeral = '[0-9][0-9.,\\s]*?(?:k|mil|m|millón|millones|b)?';
const numericText = new RegExp('^' + numeral + '$', 'iu');
const labeledPatterns = metrics.map((metric) => ({
  metric,
  prefix: new RegExp('^(?:' + metricNames[metric] + ')\\s*(?::\\s*|\\s+)(' + numeral + ')$', 'iu'),
  suffix: new RegExp('^(' + numeral + ')\\s+(?:' + metricNames[metric] + ')$', 'iu'),
  label: new RegExp('^(?:' + metricNames[metric] + ')\\s*:?$', 'iu'),
}));

const excluded = 'header, nav, aside, footer, [role="navigation"], [role="dialog"], [data-instagram-sorter]';

type ReelLink = { anchor: HTMLAnchorElement; id: string };

function visible(element: Element): boolean {
  if (element.closest('[hidden], [aria-hidden="true"], [inert]')) return false;
  if ('checkVisibility' in element && element.getClientRects().length > 0) {
    return element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  }
  for (let parent: Element | null = element; parent; parent = parent.parentElement) {
    const style = parent.ownerDocument.defaultView?.getComputedStyle(parent);
    if (style?.display === 'none' || style?.visibility === 'hidden' || style?.opacity === '0') {
      return false;
    }
    // SVG titles and other non-rendered labels may describe a rendered parent.
    if (parent.getClientRects().length > 0) break;
  }
  return true;
}

function reelId(href: string, username: string): string | null {
  try {
    const url = new URL(href, instagramOrigin);
    if (url.origin !== instagramOrigin) return null;
    const match = url.pathname.match(/^\/(?:(?<user>[\w.]+)\/)?reel\/(?<id>[A-Za-z0-9_-]{1,64})\/?$/);
    if (match?.groups && (!match.groups.user || match.groups.user.toLowerCase() === username)) {
      return match.groups.id;
    }
  } catch {
    // Ignore malformed links.
  }
  return null;
}

function instagramImageUrl(source: string | null | undefined, base: string): string | null {
  try {
    if (!source) return null;
    const url = new URL(source, base);
    const allowedHost = ['instagram.com', 'cdninstagram.com', 'fbcdn.net']
      .some((domain) => url.hostname === domain || url.hostname.endsWith('.' + domain));
    return url.protocol === 'https:' && allowedHost && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

function cardBackground(anchor: HTMLAnchorElement): string | null {
  const elements = [anchor, ...anchor.querySelectorAll<HTMLElement>('[style*="background"]')];
  for (const element of elements) {
    const background = element.style.backgroundImage;
    const match = background.match(/^url\((?:"([^"]+)"|'([^']+)'|([^()"']+))\)$/i);
    const url = instagramImageUrl(match?.[1] ?? match?.[2] ?? match?.[3], anchor.baseURI);
    if (url && visible(element)) return url;
  }
  return null;
}

function cardThumbnail(anchor: HTMLAnchorElement, background: string | null): string | null {
  for (const image of anchor.querySelectorAll('img')) {
    const url = instagramImageUrl(image.currentSrc || image.getAttribute('src'), anchor.baseURI);
    if (url && visible(image)) return url;
  }
  return background;
}

function pageLocale(element: Element): string {
  const document = element.ownerDocument;
  return new URL(document.URL).searchParams.get('hl') || document.documentElement.lang;
}

const followersLabel = 'seguidores?|followers?';
const followersAfter = new RegExp('^(' + numeral + ')\\s*(?:' + followersLabel + ')$', 'iu');
const followersBefore = new RegExp('^(?:' + followersLabel + ')\\s*:?\\s+(' + numeral + ')$', 'iu');

export function readFollowers(main: Element, username: string): MetricValue | null {
  const header = [...main.querySelectorAll('header, [role="banner"]')].find((candidate) =>
    [...candidate.querySelectorAll('h1, h2, [role="heading"], a[href]')].some((element) =>
      element.textContent?.trim().toLowerCase() === username));
  if (!header) return null;
  const locale = pageLocale(header);
  const labeledCount = (text: string) =>
    parseNumber(text.trim().match(followersAfter)?.[1] ?? text.trim().match(followersBefore)?.[1] ?? '', locale);
  const counts: MetricValue[] = [];
  for (const element of header.querySelectorAll<HTMLElement>('a, button, li, [role="link"], [aria-label], span')) {
    const shown = labeledCount(element.innerText ?? element.textContent ?? '') ??
      labeledCount(element.getAttribute('aria-label') ?? '');
    if (!shown || !visible(element)) continue;
    counts.push(shown);
    for (const titled of [element, ...element.querySelectorAll('[title]')]) {
      const title = titled.getAttribute('title') ?? '';
      const exact = labeledCount(title) ?? parseNumber(title, locale);
      if (exact && visible(titled)) counts.push(exact);
    }
  }
  const exact = counts.filter((count) => !count.approximate);
  const candidates = exact.length ? exact : counts;
  return candidates.length && candidates.every((count) => count.value === candidates[0].value) ? candidates[0] : null;
}

function readHoverMetrics(anchor: HTMLAnchorElement, locale: string) {
  const counts = [];
  for (const list of anchor.querySelectorAll<HTMLElement>('ul, [role="list"]')) {
    const items = [...list.children];
    if (items.length !== 2 || !items.every((item) =>
      item.matches('li, [role="listitem"]') && !item.querySelector('a, button, ul, [role="list"]'))) continue;
    if (!visible(list) || !items.every(visible)) continue;
    const values = items.map((item) =>
      parseNumber(((item as HTMLElement).innerText ?? item.textContent ?? '').trim(), locale));
    if (values[0] && values[1]) counts.push({ likes: values[0], comments: values[1] });
  }

  // Instagram shows a two-item overlay: the heart count followed by the comment count.
  return counts.length === 1 ? counts[0] : undefined;
}

function pairedMetric(element: Element, anchor: HTMLAnchorElement, card: Element, pattern: (typeof labeledPatterns)[number]) {
  const icon = element.closest('svg') ?? element;
  for (let group = icon.parentElement; group && card.contains(group); group = group.parentElement) {
    if (group === card && group !== anchor) break;
    if (group.querySelector('a, button')) break;
    if (!visible(group)) break;
    const text = (group.innerText ?? group.textContent ?? '').trim();
    const raw = text.match(pattern.prefix)?.[1] ?? text.match(pattern.suffix)?.[1] ?? text;
    if (numericText.test(raw)) return raw;
    if (group === anchor) break;
  }
  return null;
}

function readMetrics(card: Element, anchor: HTMLAnchorElement, locale: string) {
  const found = new Map<CountMetric, MetricValue[]>();
  const candidates = [card, ...card.querySelectorAll('[aria-label], [title], title, span, div, p, strong, small, button')];
  for (const element of candidates) {
    const labels = [element.getAttribute('aria-label'), element.getAttribute('title')];
    if (!element.children.length) labels.push(element.textContent);
    for (const label of labels) {
      if (!label?.trim()) continue;
      for (const pattern of labeledPatterns) {
        const value = label.trim();
        const direct = value.match(pattern.prefix)?.[1] ?? value.match(pattern.suffix)?.[1];
        if (!direct && !pattern.label.test(value)) continue;
        if (!visible(element)) continue;
        const raw = direct ?? pairedMetric(element, anchor, card, pattern);
        if (!raw) continue;
        const elementLocale = element.closest('[lang]:not(html)')?.getAttribute('lang');
        const parsed = parseNumber(raw, elementLocale || locale);
        if (parsed) {
          const values = found.get(pattern.metric) ?? [];
          values.push(parsed);
          found.set(pattern.metric, values);
        }
      }
    }
  }

  const result: Partial<Record<CountMetric, MetricValue>> = {};
  for (const metric of metrics) {
    const values = found.get(metric) ?? [];
    const exact = values.filter((entry) => !entry.approximate);
    const preferred = exact.length ? exact : values;
    if (preferred.length && preferred.every((entry) => entry.value === preferred[0].value)) {
      result[metric] = preferred[0];
    }
  }
  return result;
}

export function findReelGrid(document: Document, username: string) {
  const main = document.querySelector('main, [role="main"]');
  if (!main) return null;
  const links: ReelLink[] = [];
  for (const anchor of main.querySelectorAll<HTMLAnchorElement>('a[href*="/reel/"]')) {
    const id = reelId(anchor.getAttribute('href') ?? '', username);
    if (!id || anchor.closest(excluded) || !visible(anchor)) continue;
    if (!anchor.querySelector('img') && !anchor.closest('[role="grid"], [role="list"], [role="tabpanel"], article') &&
      !cardBackground(anchor) &&
      ![...anchor.querySelectorAll('[aria-label], svg title')].some((element) =>
        viewsIconLabel.test((element.getAttribute('aria-label') ?? element.textContent ?? '').trim()))) continue;
    links.push({ anchor, id });
  }
  const semanticGrids = new Set(links.map(({ anchor }) => anchor.closest('[role="grid"]')));
  if (semanticGrids.size === 1) {
    const [grid] = semanticGrids;
    if (grid && main.contains(grid)) return { main, grid, links };
  }
  let grid: Element | null = links[0]?.anchor.parentElement ?? null;
  while (grid && !links.every(({ anchor }) => grid?.contains(anchor))) grid = grid.parentElement;
  return { main, grid, links };
}

export function readReels(links: readonly ReelLink[], username: string): DetectedReel[] {
  return links.map(({ anchor, id }) => {
    const parent = anchor.parentElement;
    const card = parent && !parent.matches('main, [role="main"], [role="grid"], [role="list"]') &&
      parent.querySelectorAll('a').length === 1 ? parent : anchor;
    const locale = pageLocale(anchor);
    const background = cardBackground(anchor);
    const metrics = readMetrics(card, anchor, locale);
    const overlay = background ? readHoverMetrics(anchor, locale) : undefined;
    const likes = metrics.likes ?? overlay?.likes;
    const comments = metrics.comments ?? overlay?.comments;
    return {
      id,
      username,
      url: instagramOrigin + '/reel/' + id + '/',
      thumbnailUrl: cardThumbnail(anchor, background),
      views: metrics.views?.value ?? null,
      likes: likes?.value ?? null,
      comments: comments?.value ?? null,
      approximate: {
        views: metrics.views?.approximate || undefined,
        likes: likes?.approximate || undefined,
        comments: comments?.approximate || undefined,
      },
    };
  });
}
