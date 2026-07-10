import type { Meta, StoryObj } from '@storybook/react-native';
import { View, Text } from '@/lib/tw';
import { EmptyCard } from './EmptyCard';

const meta = {
  title: 'EmptyCard',
  component: EmptyCard,
} satisfies Meta<typeof EmptyCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { children: <Text className="text-foreground-muted text-center">No wingpeople yet.</Text> },
  render: () => (
    <View style={{ height: 220, padding: 16 }}>
      <EmptyCard>
        <Text className="text-foreground-muted text-center">No wingpeople yet.</Text>
      </EmptyCard>
    </View>
  ),
};

export const WithMultipleLines: Story = {
  args: { children: <Text className="text-foreground text-center">Nothing here yet</Text> },
  render: () => (
    <View style={{ height: 260, padding: 16 }}>
      <EmptyCard>
        <Text className="text-foreground text-center font-serif text-18">Nothing here yet</Text>
        <Text className="text-foreground-muted text-center">
          Invite a friend to see their activity show up in this space.
        </Text>
      </EmptyCard>
    </View>
  ),
};
