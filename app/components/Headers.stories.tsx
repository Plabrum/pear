// Headers — LargeHeader, LargeNavHeader, NavHeader side by side with identical
// props, so the duplication between them is visible at a glance. See
// components/STORYBOOK.md. This is the "before" reference for the Phase 5
// header consolidation (LargeHeader + LargeNavHeader merge; NavHeader stays
// separate — see the plan).
import type { Meta, StoryObj } from '@storybook/react-native';
import { action } from 'storybook/actions';
import { View, Text } from '@/lib/tw';
import { LargeHeader } from './LargeHeader';
import { LargeNavHeader } from './LargeNavHeader';
import { NavHeader } from './NavHeader';

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View className="mb-6">
      <Text className="px-4 pb-1 text-11 text-foreground-subtle">{label}</Text>
      <View className="border-b border-border-subtle">{children}</View>
    </View>
  );
}

const meta = {
  title: 'Headers/Comparison',
  component: LargeHeader,
} satisfies Meta<typeof LargeHeader>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SideBySide: Story = {
  args: { title: 'Wingpeople' },
  render: () => (
    <View className="flex-1 bg-background pt-4">
      <Section label="LargeHeader">
        <LargeHeader title="Wingpeople" />
      </Section>
      <Section label="LargeNavHeader (back=true)">
        <LargeNavHeader back onBack={action('onBack')} title="Wingpeople" />
      </Section>
      <Section label="NavHeader (back=true, sub set)">
        <NavHeader back onBack={action('onBack')} title="Wingpeople" sub="3 active" />
      </Section>
    </View>
  ),
};
