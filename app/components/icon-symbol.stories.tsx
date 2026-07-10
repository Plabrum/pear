// Icon source #1 of 3 — SF-Symbol-named abstraction over a single MaterialIcons
// glyph set (see STORYBOOK.md's "inconsistent icon sourcing" note). `IconSymbol`
// takes an SF-Symbols-style name and looks it up in a hand-maintained MAPPING to a
// MaterialIcons glyph name.
//
// This grid renders every name found in that MAPPING plus every name actually
// passed to `<IconSymbol name="...">` across app/features + app/components (grepped
// via `IconSymbol` callsites). Two of those callsite names — "plus" and
// "bubble.left" — are NOT present in MAPPING, so `MaterialIcons` receives
// `name={undefined}` for them and silently renders no glyph at runtime. Flagged
// below rather than fixed — this story only documents current state.
import type { Meta, StoryObj } from '@storybook/react-native';
import { View, Text } from '@/lib/tw';
import { colors } from '@/constants/theme';
import { IconSymbol } from './icon-symbol';

// Names declared in icon-symbol.tsx's MAPPING.
const MAPPED_NAMES = [
  'house.fill',
  'paperplane.fill',
  'chevron.left.forwardslash.chevron.right',
  'chevron.left',
  'chevron.right',
  'applelogo',
  'envelope.fill',
] as const;

// Names passed at real callsites (features/auth/login.tsx, features/profile/AddPromptModal.tsx,
// features/friends/[id]/index.tsx, components/NavHeader.tsx) that aren't in MAPPED_NAMES above.
const UNMAPPED_USED_NAMES = ['plus', 'bubble.left'] as const;

function Cell({ name, broken }: { name: string; broken?: boolean }) {
  return (
    <View className="items-center justify-center w-24 py-3">
      <IconSymbol name={name as never} size={26} color={broken ? colors.passRed : colors.ink} />
      <Text className="text-11 text-foreground-muted mt-1.5 text-center">{name}</Text>
      {broken ? <Text className="text-11 text-destructive text-center">unmapped</Text> : null}
    </View>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View className="mb-6">
      <Text className="px-4 pb-2 text-11 text-foreground-subtle">{label}</Text>
      <View className="flex-row flex-wrap px-2">{children}</View>
    </View>
  );
}

const meta = {
  title: 'Icons/SF-Symbol (icon-symbol)',
  component: IconSymbol,
} satisfies Meta<typeof IconSymbol>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllSymbols: Story = {
  args: { name: 'chevron.left', color: colors.ink },
  render: () => (
    <View className="flex-1 bg-background pt-4">
      <Section label={`Mapped in MAPPING (${MAPPED_NAMES.length})`}>
        {MAPPED_NAMES.map((name) => (
          <Cell key={name} name={name} />
        ))}
      </Section>
      <Section label={`Used at callsites but missing from MAPPING (${UNMAPPED_USED_NAMES.length})`}>
        {UNMAPPED_USED_NAMES.map((name) => (
          <Cell key={name} name={name} broken />
        ))}
      </Section>
    </View>
  ),
};
