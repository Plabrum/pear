import type { SwipeProfile } from '@/lib/api/generated/model';
import { getApiDatingProfilesSwipe } from '@/lib/api/generated/dating-profiles/dating-profiles';
import { useSwipeDeck } from '@/hooks/use-swipe-deck';

/**
 * Winger swipe deck — a thin wrapper over {@link useSwipeDeck}. Keeps its
 * historical `{ pool, index, suggest, decline }` signature so callers
 * (`profile/wingpeople/wingswipe`, `winger-tabs/scout/[id]`) are untouched.
 *
 * Writes flow through the action executor via each card's server `actions[]`
 * (suggest / decline); `formContext` injects the daterId into every body, and
 * the deck keeps its quiet-success UX (silent) while the executor still handles
 * invalidation + error toasts.
 */
export function useWingSwipe(daterId: string, initialPool: SwipeProfile[]) {
  const deck = useSwipeDeck({
    initialPool,
    fetchMore: (pageSize, offset) =>
      getApiDatingProfilesSwipe({ daterId, pageSize, pageOffset: offset }),
    actionGroup: 'dating_profile_swipe_actions',
    formContext: { daterId },
  });

  async function suggest(note: string | null): Promise<void> {
    const card = deck.currentCard;
    deck.advance();
    if (!card) return;
    const action = deck.actionFor(card, 'suggest');
    if (!action) return;
    try {
      // Suggest targets the DatingProfile (profileId); daterId comes from formContext.
      await deck.runAction(action, card.profileId, { note });
    } catch {
      deck.rollback();
    }
  }

  async function decline(): Promise<void> {
    const card = deck.currentCard;
    deck.advance();
    if (!card) return;
    const action = deck.actionFor(card, 'decline');
    // Fire-and-forget — no rollback, matches prior behavior.
    if (action) void deck.runAction(action, card.profileId).catch(() => {});
  }

  return { pool: deck.pool, index: deck.index, suggest, decline };
}
