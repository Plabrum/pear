import { StyleSheet, Platform } from 'react-native';
import { ScrollView, Text, Pressable, View } from '@/lib/tw';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import type { UseFormReturn } from 'react-hook-form';

import type { OwnDatingProfile } from '@/lib/api/generated/model';
import {
  getGetApiProfilesMeQueryKey,
  getGetApiDatingProfilesMeQueryKey,
} from '@/lib/api/generated/profiles/profiles';
import { pauseDating, resumeDating, switchToWinger } from '@/lib/api/actions';
import { toastError } from '@/lib/api/error-toast';

import { Pill } from '@/components/ui/Pill';
import { Sprout } from '@/components/ui/Sprout';
import { Card } from '@/components/ui/Card';
import { FieldLabel } from '@/components/ui/FieldLabel';
import { colors } from '@/constants/theme';

type DatingStatus = 'open' | 'break' | 'winging';

const STATUS_OPTIONS: { key: DatingStatus; label: string; sub: string }[] = [
  { key: 'open', label: 'Open to Dating', sub: 'Visible in Discover' },
  { key: 'break', label: 'Taking a Break', sub: 'Hidden from Discover' },
  { key: 'winging', label: 'Just Winging', sub: 'Hidden from Discover' },
];

interface Props {
  form: UseFormReturn<OwnDatingProfile>;
  data: OwnDatingProfile;
}

// AboutMeTab keeps a tighter, monospace label look distinct from the canonical
// FieldLabel default — preserved via the style override.
const labelStyle = {
  fontSize: 10,
  letterSpacing: 1.2,
  fontWeight: '500' as const,
  fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  marginBottom: 6,
};

export function AboutMeTab({ form, data }: Props) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const datingStatus = form.watch('datingStatus');

  const handleStatus = async (status: DatingStatus) => {
    if (status === 'winging') {
      // "Just winging" is now a role switch (the dating profile is kept but hidden).
      try {
        await switchToWinger(data.userId);
        queryClient.invalidateQueries({ queryKey: getGetApiProfilesMeQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetApiDatingProfilesMeQueryKey() });
      } catch (err) {
        toastError(err, 'Could not update status. Please try again.');
      }
      return;
    }
    // `status` is narrowed to 'open' | 'break' here — route through the transitions.
    const prev = form.getValues('datingStatus');
    form.setValue('datingStatus', status);
    try {
      await (status === 'break' ? pauseDating(data.id) : resumeDating(data.id));
      queryClient.invalidateQueries({ queryKey: getGetApiProfilesMeQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetApiDatingProfilesMeQueryKey() });
    } catch (err) {
      form.setValue('datingStatus', prev);
      toastError(err, 'Could not update status. Please try again.');
    }
  };

  const ageText = data.ageTo ? `${data.ageFrom} — ${data.ageTo}` : `${data.ageFrom}+`;
  const lookingFor = data.interestedGender.length
    ? data.interestedGender.map((g) => g.toLowerCase()).join(' · ')
    : '—';

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: 48, gap: 18 }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Dating status */}
      <View>
        <FieldLabel style={labelStyle}>Dating status</FieldLabel>
        <Card className="overflow-hidden" style={{ borderRadius: 18 }}>
          {STATUS_OPTIONS.map((opt, i) => {
            const active = datingStatus === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => handleStatus(opt.key)}
                className="flex-row items-center"
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  borderBottomWidth: i < STATUS_OPTIONS.length - 1 ? StyleSheet.hairlineWidth : 0,
                  borderBottomColor: colors.divider,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: '500',
                      color: active ? colors.leaf : colors.ink,
                    }}
                  >
                    {opt.label}
                  </Text>
                  <Text className="text-ink-dim" style={{ fontSize: 12, marginTop: 1 }}>
                    {opt.sub}
                  </Text>
                </View>
                <View
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: 10,
                    borderWidth: 2,
                    borderColor: active ? colors.leaf : 'rgba(31,27,22,0.20)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {active ? (
                    <View
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 5,
                        backgroundColor: colors.leaf,
                      }}
                    />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </Card>
      </View>

      {datingStatus !== 'open' ? (
        <View
          className="bg-primary-soft"
          style={{
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: 8,
            borderRadius: 12,
            padding: 12,
          }}
        >
          <Text className="text-primary" style={{ flex: 1, fontSize: 13, lineHeight: 18 }}>
            Your profile is hidden from Discover while you{"'"}re{' '}
            {datingStatus === 'break' ? 'on a break' : 'just winging'}.
          </Text>
        </View>
      ) : null}

      {/* Bio */}
      {data.bio ? (
        <View>
          <FieldLabel style={labelStyle}>Bio</FieldLabel>
          <Text className="text-ink-mid" style={{ fontSize: 14.5, lineHeight: 22 }}>
            {data.bio}
          </Text>
        </View>
      ) : null}

      {/* Looking for / Age range */}
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <FieldLabel style={labelStyle}>Looking for</FieldLabel>
          <Pill tone="leaf">{lookingFor}</Pill>
        </View>
        <View style={{ flex: 1 }}>
          <FieldLabel style={labelStyle}>Age range</FieldLabel>
          <Text className="text-ink" style={{ fontSize: 14, fontWeight: '500' }}>
            {ageText}
          </Text>
        </View>
      </View>

      {/* City / Religion */}
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <FieldLabel style={labelStyle}>City</FieldLabel>
          <Text className="text-ink" style={{ fontSize: 14, fontWeight: '500' }}>
            {data.city}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <FieldLabel style={labelStyle}>Religion</FieldLabel>
          <Text className="text-ink" style={{ fontSize: 14, fontWeight: '500' }}>
            {data.religion}
          </Text>
        </View>
      </View>

      {/* Interests */}
      {data.interests.length > 0 ? (
        <View>
          <FieldLabel style={labelStyle}>Interests</FieldLabel>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {data.interests.map((interest) => (
              <Pill key={interest} tone="cream">
                {interest.toLowerCase()}
              </Pill>
            ))}
          </View>
        </View>
      ) : null}

      <View style={{ marginTop: 8 }}>
        <Sprout
          block
          variant="secondary"
          onPress={() => router.push('/(tabs)/profile/edit' as any)}
        >
          Edit Profile
        </Sprout>
      </View>
    </ScrollView>
  );
}
