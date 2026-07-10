// Icon source #3 of 3 — AD HOC vector-icon imports, flagged for migration.
//
// Unlike icon-symbol.tsx (SF-Symbol-name -> MaterialIcons) and components/icons/
// (hand-drawn SVG set), these callsites import react-native-vector-icons families
// (here: Ionicons) directly and inline a glyph name, bypassing both shared
// abstractions. This is the third of the three coexisting icon-sourcing strategies
// called out in STORYBOOK.md's "inconsistent icon sourcing" note.
//
// This story does NOT modify the source files — it only documents current state so
// the ad hoc usages are visible side-by-side before a later phase migrates them
// into icon-symbol.tsx (adding MaterialIcons mappings for each glyph below) and
// removing the direct react-native-vector-icons imports from these call sites:
//   - components/Sheet.tsx           Ionicons name="close"
//   - components/ForwardSheet.tsx    Ionicons name="chevron-forward"
//   - components/LargeNavHeader.tsx  Ionicons name="chevron-back"
//   - components/AvatarPicker.tsx    Ionicons name="camera-outline"
// (components/NavHeader.tsx was also checked — it already routes its chevron
// through IconSymbol, so it's excluded here as already-clean.)
import type { Meta, StoryObj } from '@storybook/react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { View, Text } from '@/lib/tw';
import { colors } from '@/constants/theme';

const AD_HOC_ICONS: { library: string; name: string; usedIn: string }[] = [
  { library: 'Ionicons', name: 'close', usedIn: 'components/Sheet.tsx' },
  { library: 'Ionicons', name: 'chevron-forward', usedIn: 'components/ForwardSheet.tsx' },
  { library: 'Ionicons', name: 'chevron-back', usedIn: 'components/LargeNavHeader.tsx' },
  { library: 'Ionicons', name: 'camera-outline', usedIn: 'components/AvatarPicker.tsx' },
];

// Local wrapper purely so `Meta`/`StoryObj` have a `component` to key off of —
// this story documents a cross-cutting problem across 4 files, not one component.
function AdHocIconSample({
  name,
  size = 22,
  color = colors.ink,
}: {
  name: string;
  size?: number;
  color?: string;
}) {
  return <Ionicons name={name} size={size} color={color} />;
}

function Cell({ library, name, usedIn }: { library: string; name: string; usedIn: string }) {
  return (
    <View className="items-center justify-center w-32 py-3">
      <View className="items-center justify-center w-9 h-9 rounded-9 bg-surface-muted">
        <AdHocIconSample name={name} size={22} color={colors.ink} />
      </View>
      <Text className="text-11 text-foreground-muted mt-1.5 text-center">{name}</Text>
      <Text className="text-11 text-foreground-subtle text-center">{library}</Text>
      <Text className="text-11 text-foreground-subtle text-center">{usedIn}</Text>
    </View>
  );
}

const meta = {
  title: 'Icons/Ad-hoc (flagged for migration)',
  component: AdHocIconSample,
} satisfies Meta<typeof AdHocIconSample>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllAdHocIcons: Story = {
  args: { name: 'close', size: 22, color: colors.ink },
  render: () => (
    <View className="flex-1 bg-background pt-4">
      <Text className="px-4 pb-2 text-11 text-foreground-subtle">{`Direct react-native-vector-icons imports found (${AD_HOC_ICONS.length})`}</Text>
      <View className="flex-row flex-wrap px-2">
        {AD_HOC_ICONS.map((icon) => (
          <Cell key={`${icon.library}-${icon.name}`} {...icon} />
        ))}
      </View>
    </View>
  ),
};
