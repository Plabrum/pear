import { useForm } from 'react-hook-form';
import { toast } from 'sonner-native';

import { View, Text, SafeAreaView } from '@/lib/tw';
import type { Enums } from '@/types/database';
import { updateDatingProfile } from '@/lib/api/actions';
import { LargeHeader } from '@/components/ui/LargeHeader';
import { Sprout } from '@/components/ui/Sprout';

export function DiscoverPausedScreen({
  status,
  datingProfileId,
  onResume,
}: {
  status: Exclude<Enums<'dating_status'>, 'open'>;
  datingProfileId: string;
  onResume: () => void;
}) {
  const {
    handleSubmit,
    formState: { isSubmitting },
  } = useForm();

  if (status === 'winging') {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <LargeHeader title="Discover" />
        <View className="flex-1 justify-center items-center p-6">
          <Text className="text-2xl font-bold font-serif text-foreground text-center">
            Nothing to see here...
          </Text>
          <Text className="text-sm text-foreground-muted text-center mt-2 leading-[22px]">
            you{"'"}re just winging!
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  async function resume() {
    try {
      await updateDatingProfile(datingProfileId, { datingStatus: 'open' });
    } catch {
      toast.error('Something went wrong. Please try again.');
      return;
    }
    onResume();
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <LargeHeader title="Discover" />
      <View className="flex-1 justify-center items-center p-6 gap-4">
        <Text className="text-2xl font-bold font-serif text-foreground text-center">
          You{"'"}re on a break
        </Text>
        <Text className="text-sm text-foreground-muted text-center leading-[22px]">
          Your profile is hidden while you{"'"}re on a break. Take all the time you need.
        </Text>
        <Sprout onPress={handleSubmit(resume)} loading={isSubmitting}>
          Resume Discover
        </Sprout>
      </View>
    </SafeAreaView>
  );
}
