import { Redirect } from 'expo-router';
import { useSession } from '@/context/auth';

// In-memory handoff for the winger-invite deep link. The deep link
// (`wingmate://invite`) opens the app; if the user still needs to log in, we
// remember the intent here and the root gate (app/_layout.tsx) consumes it
// after auth to land them on the wingpeople screen. This lives for the process
// lifetime, which spans the launch -> login flow of a single invite tap — no
// AsyncStorage and no effect required.
let pendingWingerInvite = false;

export function peekPendingWingerInvite(): boolean {
  return pendingWingerInvite;
}

export function clearPendingWingerInvite(): void {
  pendingWingerInvite = false;
}

export default function InviteRedirect() {
  const { session, loading } = useSession();

  if (loading) return null;

  // Already authenticated — deep-link straight to wingpeople.
  if (session) return <Redirect href="/(tabs)/profile/wingpeople" />;

  // Not authenticated — remember the intent, then route to login. The root
  // gate picks this up once the session lands.
  pendingWingerInvite = true;
  return <Redirect href="/(auth)/login" />;
}
