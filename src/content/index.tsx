import { createRoot } from 'react-dom/client';
import { Toolbar, type AnalysisState } from '../components/Toolbar';
import { findReelGrid, readFollowers, readReels } from '../services/instagram.service';
import { ReelStore } from '../store/reel.store';
import type { MetricValue } from '../types/reel';
import styles from '../styles/content.css?inline';
import { profileReelsUsername, watchNavigation } from './navigation';
import { watchReels } from './observer';

const marker = 'data-instagram-sorter';
const currentProfile = () => profileReelsUsername(new URL(location.href));

type CardLinks = NonNullable<ReturnType<typeof findReelGrid>>['links'];

function mount(username: string, priorLinks: WeakMap<HTMLAnchorElement, string>) {
  const host = document.createElement('div');
  host.setAttribute(marker, '');
  const shadow = host.attachShadow({ mode: 'open' });
  const css = new CSSStyleSheet();
  css.replaceSync(styles);
  shadow.adoptedStyleSheets = [css];
  const container = document.createElement('div');
  shadow.append(container);
  const root = createRoot(container);
  const store = new ReelStore(username);
  let active = false;
  let loadingTimer: number | undefined;
  let loading = false;
  let lastLinks: CardLinks = [];
  let disposed = false;
  let reels = store.snapshot();
  let renderedReels: typeof reels | undefined;
  let renderedState: AnalysisState | undefined;
  let followers: MetricValue | null = null;
  let renderedFollowers: MetricValue | null = null;

  const isCurrent = () => !disposed && currentProfile() === username;

  function place(main: Element | null, grid: Element | null) {
    if (grid && grid !== main && grid.parentNode) {
      if (grid.previousElementSibling !== host) grid.before(host);
    } else if (main) {
      if (main.firstElementChild !== host) main.prepend(host);
    } else if (!host.isConnected) {
      document.body.append(host);
    }
  }

  function analyze() {
    if (!isCurrent()) return;
    active = true;
    loading = true;
    window.clearTimeout(loadingTimer);
    loadingTimer = window.setTimeout(() => {
      loading = false;
      refresh();
    }, 1600);
    refresh();
  }

  function render(state: AnalysisState) {
    if (renderedState === state && renderedReels === reels && renderedFollowers === followers) return;
    renderedState = state;
    renderedReels = reels;
    renderedFollowers = followers;
    root.render(<Toolbar state={state} reels={reels} username={username} followers={followers}
      onAnalyze={analyze} isCurrent={isCurrent} />);
  }

  function refresh() {
    if (!isCurrent()) return;
    try {
      const layout = findReelGrid(document, username);
      place(layout?.main ?? null, layout?.grid ?? null);
      lastLinks = layout?.links ?? [];
      if (!active) {
        render('ready');
        return;
      }
      const count = layout ? readFollowers(layout.main, username) : null;
      if (followers?.value !== count?.value || followers?.approximate !== count?.approximate) followers = count;
      const links = lastLinks.filter(({ anchor, id }) => priorLinks.get(anchor) !== id);
      if (store.add(readReels(links, username))) reels = store.snapshot();
      if (reels.length) {
        window.clearTimeout(loadingTimer);
        loading = false;
        render('results');
      } else {
        render(loading ? 'loading' : layout ? 'empty' : 'unavailable');
      }
    } catch {
      place(null, null);
      render('error');
    }
  }

  refresh();
  const stopWatching = watchReels(document, host, refresh);
  return {
    username,
    dispose() {
      disposed = true;
      window.clearTimeout(loadingTimer);
      stopWatching();
      root.unmount();
      host.remove();
      return new WeakMap(lastLinks.map(({ anchor, id }) => [anchor, id]));
    },
  };
}

function start() {
  let session: ReturnType<typeof mount> | null = null;
  let previous: { username: string; links: WeakMap<HTMLAnchorElement, string> } | null = null;
  const refreshRoute = () => {
    const username = currentProfile();
    if (username === session?.username) return;
    if (session) {
      previous = { username: session.username, links: session.dispose() };
      session = null;
    }
    if (username && !document.querySelector('[' + marker + ']')) {
      session = mount(username, previous && previous.username !== username ? previous.links : new WeakMap());
    }
  };
  const stopNavigation = watchNavigation(window, refreshRoute);
  window.addEventListener('pagehide', (event) => {
    if (!event.persisted) {
      stopNavigation();
      session?.dispose();
    }
  });
  refreshRoute();
}

start();
