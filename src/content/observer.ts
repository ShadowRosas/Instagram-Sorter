export function watchReels(document: Document, host: HTMLElement, refresh: () => void) {
  const window = document.defaultView!;
  let timer: number | undefined;
  const schedule = () => {
    if (timer !== undefined) return;
    timer = window.setTimeout(() => {
      timer = undefined;
      refresh();
    }, 120);
  };
  const observer = new MutationObserver((records) => {
    const scope = host.closest('main, [role="main"]');
    if (!host.isConnected || records.some((record) => {
      if (scope && !scope.contains(record.target) &&
          !(record.type === 'attributes' && record.target.contains(scope))) return false;
      if (record.type !== 'childList') return true;
      return [...record.addedNodes, ...record.removedNodes].some((node) => node !== host);
    })) schedule();
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['aria-label', 'aria-hidden', 'hidden', 'inert', 'href', 'src', 'srcset', 'title', 'lang', 'class', 'style'],
  });
  const onCardInteraction = (event: Event) => {
    if (event.target instanceof Element && event.target.closest('a[href*="/reel/"]')) schedule();
  };
  document.addEventListener('pointerover', onCardInteraction);
  document.addEventListener('focusin', onCardInteraction);
  return () => {
    observer.disconnect();
    window.clearTimeout(timer);
    document.removeEventListener('pointerover', onCardInteraction);
    document.removeEventListener('focusin', onCardInteraction);
  };
}
