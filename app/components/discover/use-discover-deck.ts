import { useRef } from 'react';

import type { SwipeProfile } from '@/lib/api/generated/model';
import { useSwipeDeck, type FetchMore } from '@/hooks/use-swipe-deck';

export type LikeResult = 'match' | 'liked' | 'error';

type Params = {
  /** Seed pool (from the parent's suspense query). */
  initialPool: SwipeProfile[];
  /** Fetch the next page; called automatically as the deck nears its end. */
  fetchMore: FetchMore;
};

/**
 * Discover swipe semantics composed on top of the shared `useSwipeDeck`. Exposes
 * the same `{ card, like, pass, report }` surface the screen relied on before:
 * `like` resolves to 'match' | 'liked' | 'error', `pass`/`report` are fire-and-
 * forget with optimistic advance + rollback on failure. A busy ref guards against
 * double-swipes while an action is in flight.
 */
export function useDiscoverDeck({ initialPool, fetchMore }: Params) {
  const deck = useSwipeDeck({
    initialPool,
    fetchMore,
    actionGroup: 'dating_profile_swipe_actions',
  });
  const busyRef = useRef(false);

  const card = deck.currentCard;

  async function like(): Promise<LikeResult> {
    const c = deck.currentCard;
    if (!c || busyRef.current) return 'error';
    const action = deck.actionFor(c, 'like');
    if (!action) return 'error';
    busyRef.current = true;
    deck.advance();
    try {
      const res = await deck.runAction(action, c.profileId);
      busyRef.current = false;
      return res.created_id != null ? 'match' : 'liked';
    } catch {
      deck.rollback();
      busyRef.current = false;
      return 'error';
    }
  }

  async function pass(): Promise<void> {
    const c = deck.currentCard;
    if (!c || busyRef.current) return;
    const action = deck.actionFor(c, 'pass');
    if (!action) return;
    busyRef.current = true;
    deck.advance();
    try {
      await deck.runAction(action, c.profileId);
    } catch {
      deck.rollback();
    }
    busyRef.current = false;
  }

  async function report(reason: string): Promise<void> {
    const c = deck.currentCard;
    if (!c) return;
    const action = deck.actionFor(c, 'report');
    if (!action) return;
    deck.advance();
    try {
      await deck.runAction(action, c.profileId, { reason });
    } catch {
      deck.rollback();
    }
  }

  return { card, like, pass, report };
}
