import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from '@/lib/tw';
import { GradientBlock } from './GradientBlock';

const meta = {
  title: 'GradientBlock',
  component: GradientBlock,
} satisfies Meta<typeof GradientBlock>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { name: 'A', size: 96, showInitial: true },
};

export const AllPalettes: Story = {
  render: () => (
    <View className="flex-row flex-wrap gap-3 p-4">
      {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'].map((seed) => (
        <GradientBlock key={seed} name={seed} size={72} showInitial />
      ))}
    </View>
  ),
};

export const WithRatio: Story = {
  args: { name: 'Sam', ratio: 4 / 5, width: 160, showInitial: true },
};
