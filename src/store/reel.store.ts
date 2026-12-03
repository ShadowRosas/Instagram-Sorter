import { metrics, type DetectedReel, type Reel } from '../types/reel';

export class ReelStore {
  private readonly reels = new Map<string, Reel>();

  constructor(private readonly username: string) {}

  add(detected: readonly DetectedReel[], now = new Date()): boolean {
    let changed = false;
    for (const reel of detected) {
      if (reel.username !== this.username) continue;
      const previous = this.reels.get(reel.id);
      if (!previous) {
        this.reels.set(reel.id, { ...reel, originalIndex: this.reels.size, collectedAt: now.toISOString() });
        changed = true;
        continue;
      }
      const approximate = { ...previous.approximate };
      const updated: Reel = { ...previous, thumbnailUrl: reel.thumbnailUrl ?? previous.thumbnailUrl, approximate };
      let reelChanged = updated.thumbnailUrl !== previous.thumbnailUrl;
      for (const metric of metrics) {
        if (reel[metric] === null || (previous[metric] !== null &&
            !previous.approximate[metric] && reel.approximate[metric])) continue;
        reelChanged ||= reel[metric] !== previous[metric] ||
          Boolean(reel.approximate[metric]) !== Boolean(previous.approximate[metric]);
        updated[metric] = reel[metric];
        approximate[metric] = reel.approximate[metric];
      }
      if (reelChanged) {
        this.reels.set(reel.id, updated);
        changed = true;
      }
    }
    return changed;
  }

  snapshot(): Reel[] {
    return [...this.reels.values()];
  }
}
