import { Suspense, useState } from 'react';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';

import PulseSpinner from '@/components/ui/PulseSpinner';
import { View, SafeAreaView } from '@/lib/tw';
import { colors } from '@/constants/theme';
import type { Enums } from '@/types/database';
import { useGetApiDatingProfilesSwipeCountSuspense } from '@/lib/api/generated/dating-profiles/dating-profiles';
import {
  useGetApiDatingProfilesMeSuspense,
  getGetApiDatingProfilesMeQueryKey,
} from '@/lib/api/generated/profiles/profiles';
import { useGetApiWingpeopleSuspense } from '@/lib/api/generated/contacts/contacts';
import { LargeHeader } from '@/components/ui/LargeHeader';
import ScreenSuspense from '@/components/ui/ScreenSuspense';

import type { Filter } from '@/components/discover/constants';
import { DiscoverFilters } from '@/components/discover/DiscoverFilters';
import { DiscoverPausedScreen } from '@/components/discover/DiscoverPausedScreen';
import { LikesYouPool, DiscoverFeedPool } from '@/components/discover/PoolView';
import {
  FilterEmptyState,
  WingEmptyState,
  NoMoreProfilesEmptyState,
} from '@/components/discover/EmptyStates';

function DiscoverContent() {
  const { data: likesYouCountResponse } = useGetApiDatingProfilesSwipeCountSuspense();
  const { data: wingpeopleData } = useGetApiWingpeopleSuspense();
  const wingingFor = wingpeopleData.wingingFor;
  const [activeFilters, setActiveFilters] = useState<Filter[]>([]);
  const [decidedLikesYou, setDecidedLikesYou] = useState<ReadonlySet<string>>(() => new Set());

  const likesYouCount = Math.max(0, likesYouCountResponse.count - decidedLikesYou.size);

  const toggleFilter = (key: Filter) =>
    setActiveFilters((prev) =>
      prev.includes(key) ? prev.filter((f) => f !== key) : [...prev, key]
    );
  const clearFilters = () => setActiveFilters([]);

  const wantsLikes = activeFilters.includes('likes');
  const wantsHandPicked = activeFilters.includes('handpicked');
  const filterKey = `${wantsLikes ? 1 : 0}-${wantsHandPicked ? 1 : 0}`;

  const emptyState =
    activeFilters.length === 0 ? (
      <NoMoreProfilesEmptyState />
    ) : wantsHandPicked && !wantsLikes ? (
      <WingEmptyState onInvite={() => router.push('/(tabs)/profile/wingpeople')} />
    ) : (
      <FilterEmptyState onClear={clearFilters} />
    );

  const decrementLikes = (recipientId: string) =>
    setDecidedLikesYou((prev) => (prev.has(recipientId) ? prev : new Set(prev).add(recipientId)));

  return (
    <SafeAreaView className="flex-1 bg-background">
      <LargeHeader title="Discover" />
      <DiscoverFilters
        active={activeFilters}
        onToggle={toggleFilter}
        onClearAll={clearFilters}
        counts={{ likes: likesYouCount }}
      />
      <Suspense
        fallback={
          <View className="flex-1 justify-center items-center p-6 gap-4">
            <PulseSpinner color={colors.leaf} />
          </View>
        }
      >
        {wantsLikes ? (
          <LikesYouPool
            key={`likes-${filterKey}`}
            emptyState={emptyState}
            onDecrementLikes={decrementLikes}
            handPickedOnly={wantsHandPicked}
            wingingFor={wingingFor}
          />
        ) : (
          <DiscoverFeedPool
            key={`feed-${filterKey}`}
            emptyState={emptyState}
            handPickedOnly={wantsHandPicked}
            wingingFor={wingingFor}
          />
        )}
      </Suspense>
    </SafeAreaView>
  );
}

export default function DiscoverScreen() {
  const queryClient = useQueryClient();
  const { data: datingProfile } = useGetApiDatingProfilesMeSuspense();

  if (datingProfile?.datingStatus !== 'open') {
    const status =
      (datingProfile?.datingStatus as Exclude<Enums<'dating_status'>, 'open'>) ?? 'break';
    return (
      <DiscoverPausedScreen
        status={status}
        datingProfileId={datingProfile?.id ?? ''}
        onResume={() =>
          queryClient.invalidateQueries({ queryKey: getGetApiDatingProfilesMeQueryKey() })
        }
      />
    );
  }

  const prefKey = [
    datingProfile?.ageFrom,
    datingProfile?.ageTo,
    datingProfile?.interestedGender?.join(','),
    datingProfile?.religiousPreference ?? '',
  ].join('|');

  return (
    <ScreenSuspense>
      <DiscoverContent key={prefKey} />
    </ScreenSuspense>
  );
}
