export const instagramOrigin = 'https://www.instagram.com';

const reserved = new Set([
  'about', 'accounts', 'api', 'challenge', 'developer', 'direct', 'explore',
  'legal', 'p', 'reel', 'reels', 'stories', 'web',
]);

export function profileReelsUsername(url: URL): string | null {
  if (url.origin !== instagramOrigin) return null;
  const username = url.pathname.match(/^\/([a-z0-9._]{1,30})\/reels\/?$/i)?.[1].toLowerCase();
  return username && !reserved.has(username) ? username : null;
}

export function watchNavigation(window: Window, onNavigate: () => void) {
  let previousUrl = window.location.href;
  const check = () => {
    if (previousUrl === window.location.href) return;
    previousUrl = window.location.href;
    onNavigate();
  };

  const navigation = (window as Window & { navigation?: EventTarget }).navigation;
  navigation?.addEventListener('currententrychange', check);
  window.addEventListener('popstate', check);
  window.addEventListener('pageshow', check);
  const interval = window.setInterval(check, 300);
  return () => {
    navigation?.removeEventListener('currententrychange', check);
    window.removeEventListener('popstate', check);
    window.removeEventListener('pageshow', check);
    window.clearInterval(interval);
  };
}
