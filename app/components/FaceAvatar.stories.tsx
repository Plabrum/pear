import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from '@/lib/tw';
import { FaceAvatar } from './FaceAvatar';

const meta = {
  title: 'FaceAvatar',
  component: FaceAvatar,
} satisfies Meta<typeof FaceAvatar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Initials: Story = {
  args: { name: 'Sam' },
};

export const WithPhoto: Story = {
  args: { name: 'Sam', photoUri: 'https://picsum.photos/seed/pear-avatar/200/200' },
};

export const WithRing: Story = {
  args: { name: 'Jess', ring: 2 },
};

export const Sizes: Story = {
  args: { name: 'Ana' },
  render: () => (
    <View className="flex-row items-center gap-3 p-4">
      <FaceAvatar name="Ana" size={24} />
      <FaceAvatar name="Ben" size={40} />
      <FaceAvatar name="Cleo" size={56} />
      <FaceAvatar name="Dev" size={80} />
    </View>
  ),
};
