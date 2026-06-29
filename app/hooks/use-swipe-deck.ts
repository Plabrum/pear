import { useRef, useState } from 'react';

import type { SwipeProfile } from '@/lib/api/generated/model';
import { useActionExecutor } from '@/hooks/actions/use-action-executor';
import {
  shortKey,
  type ActionDTO,
  type ActionExecutionResponse,
  type ActionGroupType,
} from '@/lib/actions/types';

const PAGE_SIZE = 20;
const PREFETCH_WITHIN = 3;

export type FetchMore = (pageSize: number, offset: number) => Promise<SwipeProfile[]>;

type Params = {
  /** Seed pool (typically from the parent's suspense query). */
  initialPool: SwipeProfile[];
  /** Fetch the next page; called automatically as the deck nears its end. */
  fetchMore: FetchMore;
  /** The action group every swipe routes through. */
  actionGroup: ActionGroupType;
  /** Extra body fields injected into every action (e.g. `{ daterId }`). */
  formContext?: Record<string, unknown>;
};

/**
 * Shared swipe-deck plumbing for the dater discover feed and the winger pool.
 * Owns the pool + cursor, pagination/prefetch, and routing each swipe through
 * the action executor. Callers compose their own swipe semantics (like/pass vs
 * suggest/decline) on top of `advance` / `rollback` / `runAction`.
 */
export function useSwipeDeck({ initialPool, fetchMore, actionGroup, formContext }: Params) {
  const [pool, setPool] = useState(initialPool);
  const [index, setIndex] = useState(0);

  const offsetRef = useRef(initialPool.length);
  const loadingMoreRef = useRef(false);

  const executor = useActionExecutor({ actionGroup, formContext });

  const currentCard = pool[index] ?? null;

  async function loadMore() {
    if (loadingMoreRef.current) return;
    loadingMoreRef.current = true;
    const data = await fetchMore(PAGE_SIZE, offsetRef.current);
    if (data.length > 0) {
      setPool((prev) => [...prev, ...data]);
      offsetRef.current += data.length;
    }
    loadingMoreRef.current = false;
  }

  /** Optimistically advance to the next card; prefetch when nearing the end. */
  function advance() {
    const next = index + 1;
    setIndex(next);
    if (next >= pool.length - PREFETCH_WITHIN) void loadMore();
  }

  /** Undo the most recent advance (rollback after a failed action). */
  function rollback() {
    setIndex((prev) => Math.max(0, prev - 1));
  }

  function actionFor(card: SwipeProfile, key: string): ActionDTO | undefined {
    return (card.actions ?? []).find((a) => shortKey(a.action) === key);
  }

  /** Execute a card's named server action (silent — the deck owns its own UX). */
  function runAction(
    action: ActionDTO,
    objectId: string,
    data?: Record<string, unknown>
  ): Promise<ActionExecutionResponse> {
    const body = data ? { action: action.action, data } : undefined;
    return executor.executeAction(action, body, { objectId, silent: true });
  }

  return {
    pool,
    index,
    currentCard,
    advance,
    rollback,
    actionFor,
    runAction,
    loadMore,
  };
}
