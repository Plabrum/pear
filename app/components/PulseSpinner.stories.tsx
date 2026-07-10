import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from '@/lib/tw';
import { colors } from '@/constants/theme';
import PulseSpinner from './PulseSpinner';

const meta = {
  title: 'PulseSpinner',
  component: PulseSpinner,
} satisfies Meta<typeof PulseSpinner>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <View className="p-4">
      <PulseSpinner />
    </View>
  ),
};

export const CustomColor: Story = {
  render: () => (
    <View className="p-4">
      <PulseSpinner color={colors.decorativeSkin} />
    </View>
  ),
};
