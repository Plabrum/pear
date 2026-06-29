import { Modal, StyleSheet } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { toast } from 'sonner-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/context/auth';
import {
  useGetApiProfilesMeSuspense,
  useGetApiDatingProfilesMeSuspense,
  getGetApiDatingProfilesMeQueryKey,
  getGetApiProfilesMeQueryKey,
} from '@/lib/api/generated/profiles/profiles';
import {
  switchToWinger,
  switchToDater,
  pauseDating,
  resumeDating,
} from '@/lib/api/actions';
import { useGetApiWingpeopleSuspense } from '@/lib/api/generated/contacts/contacts';
import { View, Text, ScrollView, Pressable, SafeAreaView } from '@/lib/tw';
import ScreenSuspense from '@/components/ui/ScreenSuspense';
import { SectionLabel } from '@/components/ui/SectionLabel';
import { colors } from '@/constants/theme';

const INK = colors.ink;
const INK3 = colors.inkDim;
const LINE = colors.divider;
const DANGER = colors.passRed;

const STATUS_OPTIONS = [
  { label: 'Open to Dating', value: 'open' as const },
  { label: 'Taking a Break', value: 'break' as const },
  { label: 'Just Winging', value: 'winging' as const },
];

const STATUS_LABEL: Record<string, string> = Object.fromEntries(
  STATUS_OPTIONS.map((o) => [o.value, o.label])
);

type RowProps = {
  label: string;
  detail?: string;
  danger?: boolean;
  last?: boolean;
  onPress?: () => void;
};

function Row({ label, detail, danger, last, onPress }: RowProps) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center"
      style={{
        minHeight: 50,
        paddingHorizontal: 16,
        borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth,
        borderBottomColor: LINE,
      }}
    >
      <Text
        style={{
          flex: 1,
          fontSize: 15,
          fontWeight: '500',
          color: danger ? DANGER : INK,
        }}
      >
        {label}
      </Text>
      {detail ? (
        <Text className="text-ink-dim" style={{ fontSize: 14, marginRight: 8 }}>
          {detail}
        </Text>
      ) : null}
      {!danger ? <Ionicons name="chevron-forward" size={14} color={INK3} /> : null}
    </Pressable>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: 22 }}>
      <SectionLabel style={{ letterSpacing: 1.2, paddingHorizontal: 24, paddingTop: 18 }}>
        {title}
      </SectionLabel>
      <View
        className="bg-surface"
        style={{
          borderRadius: 18,
          marginHorizontal: 16,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: LINE,
        }}
      >
        {children}
      </View>
    </View>
  );
}

function SettingsScreenInner() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { signOut } = useAuth();
  const insets = useSafeAreaInsets();

  const { data: profile } = useGetApiProfilesMeSuspense();
  const { data: datingProfile } = useGetApiDatingProfilesMeSuspense();
  const { data: wingpeopleData } = useGetApiWingpeopleSuspense();

  const [statusPickerVisible, setStatusPickerVisible] = useState(false);

  const wingCount = wingpeopleData.wingpeople.length;
  const phoneDetail = profile?.phoneNumber ?? undefined;

  // "Winging" is no longer a dating_status — it's role === winger. Project the two
  // independent lifecycles (profile role + dating status) back onto the 3-way UI.
  const isWinger = profile?.role === 'winger';
  const currentStatus = isWinger ? 'winging' : datingProfile?.datingStatus;
  const statusDetail = currentStatus ? STATUS_LABEL[currentStatus] : undefined;

  const updateStatus = useMutation({
    mutationFn: async (target: 'open' | 'break' | 'winging') => {
      if (!profile) throw new Error('No profile');
      if (target === 'winging') {
        if (!isWinger) await switchToWinger(profile.id);
        return;
      }
      // target is open|break — first leave winger mode, then set the dating status.
      if (isWinger) await switchToDater(profile.id);
      if (!datingProfile) return;
      if (target === 'break' && datingProfile.datingStatus !== 'break') {
        await pauseDating(datingProfile.id);
      }
      if (target === 'open' && datingProfile.datingStatus !== 'open') {
        await resumeDating(datingProfile.id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: getGetApiDatingProfilesMeQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetApiProfilesMeQueryKey() });
    },
    onError: () => toast.error("Couldn't update dating status. Try again."),
    onSettled: () => setStatusPickerVisible(false),
  });

  const handleSelectStatus = (value: 'open' | 'break' | 'winging') => {
    if (value === currentStatus) {
      setStatusPickerVisible(false);
      return;
    }
    updateStatus.mutate(value);
  };

  const handleLogOut = async () => {
    const { error } = await signOut();
    if (error) toast.error('Could not log out. Please try again.');
  };

  return (
    <SafeAreaView className="flex-1 bg-canvas" edges={['top']}>
      <View
        className="flex-row items-center"
        style={{ paddingHorizontal: 12, paddingTop: 8, paddingBottom: 8, gap: 4 }}
      >
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          style={{ padding: 8, marginLeft: -4 }}
        >
          <Ionicons name="chevron-back" size={22} color={INK} />
        </Pressable>
        <Text className="font-serif text-ink" style={{ fontSize: 26, letterSpacing: -0.4 }}>
          Settings
        </Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: 4, paddingBottom: 100 }}
      >
        <Section title="Account">
          <Row label="Phone" detail={phoneDetail} />
          <Row label="Connected accounts" detail="Apple" />
          <Row
            label="Dating status"
            detail={statusDetail}
            onPress={datingProfile ? () => setStatusPickerVisible(true) : undefined}
            last
          />
        </Section>

        {/* ── Dating Status Picker ─────────────────────────────────────────────── */}
        <Modal
          visible={statusPickerVisible}
          animationType="slide"
          transparent
          onRequestClose={() => setStatusPickerVisible(false)}
        >
          <View style={{ flex: 1, backgroundColor: 'rgba(31,27,22,0.45)' }}>
            <Pressable style={{ flex: 1 }} onPress={() => setStatusPickerVisible(false)} />
            <View
              style={{
                backgroundColor: colors.canvas,
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                paddingTop: 14,
                paddingBottom: insets.bottom + 24,
              }}
            >
              <View
                style={{
                  alignSelf: 'center',
                  width: 40,
                  height: 4,
                  borderRadius: 2,
                  backgroundColor: LINE,
                  marginBottom: 18,
                }}
              />
              <Text
                style={{
                  fontFamily: 'DMSerifDisplay_400Regular',
                  fontSize: 22,
                  letterSpacing: -0.3,
                  color: INK,
                  paddingHorizontal: 20,
                  marginBottom: 14,
                }}
              >
                Dating Status
              </Text>
              {STATUS_OPTIONS.map((opt) => {
                const selected = currentStatus === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => !updateStatus.isPending && handleSelectStatus(opt.value)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingHorizontal: 20,
                      paddingVertical: 16,
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: LINE,
                      opacity: updateStatus.isPending ? 0.5 : 1,
                    }}
                  >
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 16,
                        fontWeight: selected ? '600' : '400',
                        color: selected ? colors.leaf : INK,
                      }}
                    >
                      {opt.label}
                    </Text>
                    {selected ? <Ionicons name="checkmark" size={20} color={colors.leaf} /> : null}
                  </Pressable>
                );
              })}
            </View>
          </View>
        </Modal>

        <Section title="Wingpeople">
          <Row label="Who can suggest profiles" detail="Wingpeople" />
          <Row
            label="Manage wingpeople"
            detail={wingCount === 1 ? '1 active' : `${wingCount} active`}
            onPress={() => router.push('/(tabs)/profile/wingpeople' as any)}
            last
          />
        </Section>

        <Section title="Notifications">
          <Row label="New matches" detail="On" />
          <Row label="Messages" detail="On" />
          <Row label="Wing suggestions" detail="On" />
          <Row label="Quiet hours" detail="10pm — 8am" last />
        </Section>

        <Section title="Privacy & legal">
          <Row label="Block list" />
          <Row label="Data & permissions" />
          <Row label="Terms" />
          <Row label="Privacy policy" last />
        </Section>

        <Section title="">
          <Row label="Take a break from dating" />
          <Row label="Log out" onPress={handleLogOut} />
          <Row label="Delete account" danger last />
        </Section>

        <Text
          className="text-ink-mid"
          style={{
            opacity: 0.5,
            fontSize: 11,
            textAlign: 'center',
            marginTop: 4,
          }}
        >
          Pear · v0
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

export default function SettingsScreen() {
  return (
    <ScreenSuspense>
      <SettingsScreenInner />
    </ScreenSuspense>
  );
}
