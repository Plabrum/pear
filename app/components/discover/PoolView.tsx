import React, { useCallback, useState } from 'react';

import { View } from '@/lib/tw';
import {
  getApiDatingProfilesSwipe,
  useGetApiDatingProfilesSwipeSuspense,
} from '@/lib/api/generated/dating-profiles/dating-profiles';
import type { SwipeProfile, WingingForRow } from '@/lib/api/generated/model';
import { type FetchMore } from '@/hooks/use-swipe-deck';

import { PAGE_SIZE } from './constants';
import { useDiscoverDeck } from './use-discover-deck';
import { DiscoverCard } from './DiscoverCard';
import { MatchOverlay } from './MatchOverlay';

type PoolViewProps = {
  initialPool: SwipeProfile[];
  fetchMore: FetchMore;
  emptyState: React.ReactNode;
  onDecrementLikes: ((recipientId: string) => void) | null;
  wingingFor: WingingForRow[];
};

function PoolView({
  initialPool,
  fetchMore,
  emptyState,
  onDecrementLikes,
  wingingFor,
}: PoolViewProps) {
  const { card, like, pass, report } = useDiscoverDeck({ initialPool, fetchMore });
  const [matchCard, setMatchCard] = useState<SwipeProfile | null>(null);

  async function handleLike() {
    if (!card) return;
    const decidedCard = card;
    onDecrementLikes?.(decidedCard.userId);
    const result = await like();
    if (result === 'match') setMatchCard(decidedCard);
  }

  async function handlePass() {
    if (!card) return;
    onDecrementLikes?.(card.userId);
    await pass();
  }

  async function handleReport(reason: string) {
    if (!card) return;
    onDecrementLikes?.(card.userId);
    await report(reason);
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
          onPass={handlePass}
          onReport={handleReport}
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

export function LikesYouPool({
  emptyState,
  onDecrementLikes,
  handPickedOnly,
  wingingFor,
}: {
  emptyState: React.ReactNode;
  onDecrementLikes: ((recipientId: string) => void) | null;
  handPickedOnly: boolean;
  wingingFor: WingingForRow[];
}) {
  const params = {
    pageSize: PAGE_SIZE,
    pageOffset: 0,
    likesYouOnly: true,
    ...(handPickedOnly && { wingerOnly: true }),
  };
  const { data: pool } = useGetApiDatingProfilesSwipeSuspense(params);

  const fetchMore = useCallback<FetchMore>(
    (pageSize, offset) =>
      getApiDatingProfilesSwipe({
        pageSize,
        pageOffset: offset,
        likesYouOnly: true,
        ...(handPickedOnly && { wingerOnly: true }),
      }),
    [handPickedOnly]
  );

  return (
    <PoolView
      initialPool={pool}
      fetchMore={fetchMore}
      emptyState={emptyState}
      onDecrementLikes={onDecrementLikes}
      wingingFor={wingingFor}
    />
  );
}

export function DiscoverFeedPool({
  emptyState,
  handPickedOnly,
  wingingFor,
}: {
  emptyState: React.ReactNode;
  handPickedOnly: boolean;
  wingingFor: WingingForRow[];
}) {
  const params = {
    pageSize: PAGE_SIZE,
    pageOffset: 0,
    ...(handPickedOnly && { wingerOnly: true }),
  };
  const { data: pool } = useGetApiDatingProfilesSwipeSuspense(params);

  const fetchMore = useCallback<FetchMore>(
    (pageSize, offset) =>
      getApiDatingProfilesSwipe({
        pageSize,
        pageOffset: offset,
        ...(handPickedOnly && { wingerOnly: true }),
      }),
    [handPickedOnly]
  );

  return (
    <PoolView
      initialPool={pool}
      fetchMore={fetchMore}
      emptyState={emptyState}
      onDecrementLikes={null}
      wingingFor={wingingFor}
    />
  );
}
