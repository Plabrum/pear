import '../global.css';
import 'react-native-url-polyfill/auto';
import 'react-native-reanimated';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { Stack, Redirect, useSegments, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Toaster } from 'sonner-native';
import { useQuery, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useFonts } from 'expo-font';
import { DMSerifDisplay_400Regular } from '@expo-google-fonts/dm-serif-display';
import {
  Geist_400Regular,
  Geist_500Medium,
  Geist_600SemiBold,
  Geist_700Bold,
} from '@expo-google-fonts/geist';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { AuthProvider, useSession } from '@/context/auth';
import { queryClient } from '@/lib/queryClient';
import {
  getApiProfilesMe,
  getGetApiProfilesMeQueryKey,
  getApiDatingProfilesMe,
  getGetApiDatingProfilesMeQueryKey,
} from '@/lib/api/generated/profiles/profiles';
import { registerPushToken } from '@/lib/push';
import Splash from '@/components/ui/Splash';
import { peekPendingWingerInvite, clearPendingWingerInvite } from './invite';

export const unstable_settings = {
  anchor: '(tabs)',
};

// Route groups the auth gate can land a user in, plus their concrete entry href.
type Gate = { group: string; href: Href };

// Declarative auth gate — mirrors the routing table in CLAUDE.md. Guard clauses
// run top-to-bottom so the priority (auth -> onboarding -> invite -> winger ->
// dater) is explicit, with a single return per branch.
function resolveGate(args: {
  session: boolean;
  needsOnboarding: boolean;
  isWinger: boolean;
  pendingInvite: boolean;
}): Gate {
  if (!args.session) return { group: '(auth)', href: '/(auth)/login' };
  if (args.needsOnboarding) return { group: '(onboarding)', href: '/(onboarding)' };
  // A pending winger-invite deep link overrides the default landing for any
  // authenticated, onboarded user — drop them on wingpeople.
  if (args.pendingInvite) return { group: '(tabs)', href: '/(tabs)/profile/wingpeople' };
  if (args.isWinger) return { group: '(winger-tabs)', href: '/(winger-tabs)/friends' };
  return { group: '(tabs)', href: '/(tabs)/discover' };
}

// Top-level routes that own their own navigation and must not be yanked by the
// gate (utility/standalone screens + the self-redirecting deep-link handlers).
const GATE_EXEMPT_GROUPS = new Set(['settings', 'invite', 'magic-link']);

function AppShell() {
  const { session, loading: authLoading } = useSession();

  const { data: profile, isPending: profilePending } = useQuery({
    queryKey: getGetApiProfilesMeQueryKey(),
    queryFn: getApiProfilesMe,
    enabled: !!session,
  });
  const { data: datingProfile, isPending: datingPending } = useQuery({
    queryKey: getGetApiDatingProfilesMeQueryKey(),
    queryFn: getApiDatingProfilesMe,
    enabled: !!session,
  });

  const loading = authLoading || (!!session && (profilePending || datingPending));

  // Push-token registration is a sanctioned mount/identity effect (genuine
  // external system), not a routing effect — left in place per CLAUDE.md.
  useEffect(() => {
    if (session?.user.id) registerPushToken(session.user.id);
  }, [session?.user.id]);

  const segments = useSegments();
  const currentGroup = segments[0];

  if (loading) return <Splash />;

  const needsOnboarding =
    !!session && (!profile?.chosenName || (!datingProfile && profile?.role !== 'winger'));
  // `role` is the single source of current mode — "winging" is just role === winger.
  const isWinger = !!session && profile?.role === 'winger';
  const pendingInvite = peekPendingWingerInvite();

  const gate = resolveGate({
    session: !!session,
    needsOnboarding,
    isWinger,
    pendingInvite,
  });

  // The user has reached their gated destination group — consume the one-shot
  // invite intent so later launches route normally.
  if (pendingInvite && currentGroup === gate.group) clearPendingWingerInvite();

  const needsRedirect =
    !!currentGroup && currentGroup !== gate.group && !GATE_EXEMPT_GROUPS.has(currentGroup);

  return (
    <>
      {needsRedirect && <Redirect href={gate.href} />}
      <Stack screenOptions={{ animation: 'none' }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="(winger-tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
        <Stack.Screen name="invite" options={{ headerShown: false }} />
        <Stack.Screen name="magic-link" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [fontsLoaded] = useFonts({
    DMSerifDisplay: DMSerifDisplay_400Regular,
    Geist: Geist_400Regular,
    Geist_500Medium,
    Geist_600SemiBold,
    Geist_700Bold,
  });

  if (!fontsLoaded) return <Splash />;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
              <AppShell />
              <Toaster position="bottom-center" richColors />
              <StatusBar style="auto" />
            </ThemeProvider>
          </AuthProvider>
        </QueryClientProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
