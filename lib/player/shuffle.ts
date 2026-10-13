/**
 * A shuffle bag: every track once before any repeats, and when the bag refills the first draw is
 * never the track that just played. Pure, so the player can be reasoned about without a browser.
 */
export interface ShuffleBag {
  readonly ids: readonly string[];
  readonly order: readonly string[];
  readonly pos: number;
}

function shuffled<T>(list: readonly T[], rnd: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function makeBag(ids: readonly string[], rnd: () => number = Math.random): ShuffleBag {
  return { ids, order: shuffled(ids, rnd), pos: 0 };
}

/** The next id and the bag after drawing it. `avoid` is the id that just played. */
export function draw(bag: ShuffleBag, avoid?: string, rnd: () => number = Math.random): { id: string | null; bag: ShuffleBag } {
  if (bag.ids.length === 0) return { id: null, bag };
  let { order, pos } = bag;
  if (pos >= order.length) {
    order = shuffled(bag.ids, rnd);
    pos = 0;
    if (order.length > 1 && avoid && order[0] === avoid) {
      // Swap the repeat away from the front.
      const k = 1 + Math.floor(rnd() * (order.length - 1));
      const copy = [...order];
      [copy[0], copy[k]] = [copy[k], copy[0]];
      order = copy;
    }
  }
  return { id: order[pos], bag: { ids: bag.ids, order, pos: pos + 1 } };
}

/** Same bag, new catalogue (station change or 18+ unlock). Keeps nothing from the old order. */
export function rebag(ids: readonly string[], rnd: () => number = Math.random): ShuffleBag {
  return makeBag(ids, rnd);
}
