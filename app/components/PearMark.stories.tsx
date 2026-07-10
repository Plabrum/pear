import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from '@/lib/tw';
import { colors } from '@/constants/theme';
import { PearMark } from './PearMark';

const meta = {
  title: 'PearMark',
  component: PearMark,
} satisfies Meta<typeof PearMark>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Soft: Story = {
  args: { variant: 'soft', size: 64 },
};

export const Flat: Story = {
  args: { variant: 'flat', size: 64 },
};

export const Outline: Story = {
  args: { variant: 'outline', size: 64 },
};

export const CustomColor: Story = {
  render: () => (
    <View className="p-4">
      <PearMark variant="flat" size={64} color={colors.decorativeSkin} />
    </View>
  ),
};
