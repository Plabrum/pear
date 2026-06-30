import React, { useState } from 'react';

import { View } from '@/lib/tw';
import type { SwipeProfile, WingingForRow } from '@/lib/api/generated/model';

import { useDiscoverDeck } from './use-discover-deck';
import { DiscoverCard } from './DiscoverCard';
import { MatchOverlay } from './MatchOverlay';

type DiscoverDeckProps = {
  likesYouOnly: boolean;
  handPickedOnly: boolean;
  /** Preference signature appended to the feed cache key (see useDiscoverDeck). */
  cacheKeySuffix: readonly unknown[];
  emptyState: React.ReactNode;
  wingingFor: WingingForRow[];
};

/**
 * The dater discover deck: the feed selectors (`likesYouOnly` / `handPickedOnly`)
 * flow straight into the query key, so toggling filters re-fetches the right feed
 * with no remount. Renders the head card and a match overlay on a mutual like.
 */
export function DiscoverDeck({
  likesYouOnly,
  handPickedOnly,
  cacheKeySuffix,
  emptyState,
  wingingFor,
}: DiscoverDeckProps) {
  const { card, like, pass, report } = useDiscoverDeck({
    likesYouOnly,
    handPickedOnly,
    cacheKeySuffix,
  });
  const [matchCard, setMatchCard] = useState<SwipeProfile | null>(null);

  async function handleLike() {
    if (!card) return;
    const decidedCard = card;
    const result = await like();
    if (result === 'match') setMatchCard(decidedCard);
  }

  if (card == null) {
    return <View className="flex-1 px-3.5 pb-2">{emptyState}</View>;
  }

  return (
    <>
      <View className="flex-1 px-3.5 pb-2">
        <DiscoverCard
          card={card}
          onLike={handleLike}
          onPass={pass}
          onReport={report}
          wingingFor={wingingFor}
        />
      </View>
      {matchCard && (
        <MatchOverlay
          card={matchCard}
          onClose={() => setMatchCard(null)}
          onMessage={() => setMatchCard(null)}
        />
      )}
    </>
  );
}
