// Icon source #2 of 3 — hand-drawn SVG icon components (react-native-svg), the
// centralized icon set this file's own header comment calls "the single source,
// avoiding re-declaration across callsites." One of the six (SettingsIcon)
// actually delegates to Feather rather than drawing raw SVG paths itself, but is
// exported from here as part of the same set. See STORYBOOK.md's "inconsistent
// icon sourcing" note — this is one of three coexisting icon strategies (see also
// icon-symbol.stories.tsx and AdHocIcons.stories.tsx).
import type { Meta, StoryObj } from '@storybook/react-native';
import { View, Text } from '@/lib/tw';
import { colors } from '@/constants/theme';
import {
  ArrowUpIcon,
  BackIcon,
  PlusIcon,
  SendIcon,
  SettingsIcon,
  XIcon,
  type IconProps,
} from './index';

const ICONS: { name: string; Icon: (props: IconProps) => React.ReactElement }[] = [
  { name: 'BackIcon', Icon: BackIcon },
  { name: 'SendIcon', Icon: SendIcon },
  { name: 'SettingsIcon', Icon: SettingsIcon },
  { name: 'PlusIcon', Icon: PlusIcon },
  { name: 'ArrowUpIcon', Icon: ArrowUpIcon },
  { name: 'XIcon', Icon: XIcon },
];

function Cell({ name, Icon }: { name: string; Icon: (props: IconProps) => React.ReactElement }) {
  return (
    <View className="items-center justify-center w-24 py-3">
      <View className="items-center justify-center w-9 h-9 rounded-9 bg-surface-muted">
        <Icon color={colors.ink} size={22} />
      </View>
      <Text className="text-11 text-foreground-muted mt-1.5 text-center">{name}</Text>
    </View>
  );
}

const meta = {
  title: 'Icons/Hand-drawn (components/icons)',
  component: BackIcon,
} satisfies Meta<typeof BackIcon>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllIcons: Story = {
  args: { color: colors.ink, size: 22 },
  render: () => (
    <View className="flex-1 bg-background pt-4">
      <Text className="px-4 pb-2 text-11 text-foreground-subtle">{`All exports (${ICONS.length})`}</Text>
      <View className="flex-row flex-wrap px-2">
        {ICONS.map(({ name, Icon }) => (
          <Cell key={name} name={name} Icon={Icon} />
        ))}
      </View>
    </View>
  ),
};
