import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from '@/lib/tw';
import { WingStack, type WingStackItem } from './WingStack';

const ITEMS: WingStackItem[] = [
  { name: 'Ana' },
  { name: 'Ben' },
  { name: 'Cleo' },
  { name: 'Dev' },
  { name: 'Eve' },
];

const meta = {
  title: 'WingStack',
  component: WingStack,
} satisfies Meta<typeof WingStack>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SingleItem: Story = {
  args: { items: ITEMS.slice(0, 1), label: '1 wingperson' },
};

export const ThreeItems: Story = {
  args: { items: ITEMS.slice(0, 3), label: '3 wingpeople' },
};

export const FiveItemsWithOverflow: Story = {
  args: { items: ITEMS, max: 3, label: '5 wingpeople' },
};

export const CustomSize: Story = {
  args: { items: ITEMS },
  render: () => (
    <View className="p-4">
      <WingStack items={ITEMS} size={40} max={4} label="Custom size" />
    </View>
  ),
};
