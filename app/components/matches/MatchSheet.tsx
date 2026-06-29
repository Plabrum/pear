import { KeyboardAvoidingView, Modal, Platform } from 'react-native';
import PulseSpinner from '@/components/ui/PulseSpinner';
import { router } from 'expo-router';
import { Image } from 'expo-image';

import { View, Text, Pressable, ScrollView } from '@/lib/tw';
import ScreenSuspense from '@/components/ui/ScreenSuspense';
import type { MatchSummary } from '@/lib/api/generated/model';
import { GradientBlock } from '@/components/ui/GradientBlock';
import { Pill } from '@/components/ui/Pill';
import { Sprout } from '@/components/ui/Sprout';
import { XIcon } from '@/components/ui/icons';
import { colors } from '@/constants/theme';
import { matchedAgo } from '@/lib/time';
import { SheetBody } from './SheetBody';

type MatchSheetProps = {
  match: MatchSummary | null;
  visible: boolean;
  onClose: () => void;
};

export function MatchSheet({ match, visible, onClose }: MatchSheetProps) {
  if (!match) return null;

  const { other } = match;
  const interests: string[] = other.interests ?? [];
  const name = other.chosenName ?? 'Someone';
  const subtitleParts = [matchedAgo(match.createdAt), other.city].filter(Boolean);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: colors.canvas }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: 24 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Handle bar */}
          <View
            className="bg-border"
            style={{
              alignSelf: 'center',
              width: 40,
              height: 4,
              borderRadius: 2,
              marginTop: 8,
              marginBottom: 12,
            }}
          />

          {/* Header row: name + age + subtitle, close button */}
          <View
            style={{
              paddingHorizontal: 20,
              paddingBottom: 16,
              flexDirection: 'row',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <View style={{ flex: 1, minWidth: 0 }}>
              <View className="flex-row items-baseline">
                <Text
                  className="text-ink"
                  style={{
                    fontFamily: 'DMSerifDisplay',
                    fontSize: 32,
                    letterSpacing: -0.5,
                  }}
                  numberOfLines={1}
                >
                  {name}
                </Text>
                {other.age != null && (
                  <Text
                    className="text-ink-mid"
                    style={{
                      fontSize: 22,
                      marginLeft: 8,
                      fontWeight: '400',
                    }}
                  >
                    {other.age}
                  </Text>
                )}
              </View>
              {subtitleParts.length > 0 && (
                <Text className="text-ink-dim" style={{ fontSize: 13, marginTop: 2 }}>
                  {subtitleParts.join(' · ')}
                </Text>
              )}
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={12}
              className="bg-surface border border-border"
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <XIcon size={16} color={colors.ink} />
            </Pressable>
          </View>

          {/* Photo */}
          <View style={{ paddingHorizontal: 20 }}>
            <View
              className="bg-surface"
              style={{
                borderRadius: 22,
                overflow: 'hidden',
                aspectRatio: 4 / 5,
              }}
            >
              {other.firstPhoto ? (
                <Image
                  source={{ uri: other.firstPhoto }}
                  style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
                  contentFit="cover"
                  transition={200}
                />
              ) : (
                <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
                  <GradientBlock name={name} radius={0} />
                </View>
              )}
            </View>
          </View>

          {/* Bio + interests */}
          <View style={{ paddingHorizontal: 20, paddingTop: 20, gap: 16 }}>
            {other.bio != null && other.bio.length > 0 && (
              <Text className="text-ink-mid" style={{ fontSize: 15, lineHeight: 22 }}>
                {other.bio}
              </Text>
            )}
            {interests.length > 0 && (
              <View className="flex-row flex-wrap gap-1.5">
                {interests.map((interest, i) => (
                  <Pill key={`${interest}-${i}`} label={interest} tone="cream" />
                ))}
              </View>
            )}
          </View>

          {/* Wing note + prompts (lazy) */}
          {visible && (
            <ScreenSuspense
              fallback={
                <View style={{ paddingTop: 24, alignItems: 'center' }}>
                  <PulseSpinner color={colors.leaf} />
                </View>
              }
            >
              <SheetBody match={match} />
            </ScreenSuspense>
          )}
        </ScrollView>

        {/* Sticky CTA */}
        <View
          className="bg-surface border-t border-border"
          style={{
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: 24,
          }}
        >
          <Sprout
            block
            size="lg"
            onPress={() => {
              onClose();
              router.push(`/(tabs)/messages/${match.matchId}` as never);
            }}
          >
            {match.hasMessages ? 'Open conversation' : 'Start conversation'}
          </Sprout>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
