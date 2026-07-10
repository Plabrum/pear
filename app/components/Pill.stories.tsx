import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from '@/lib/tw';
import { Pill } from './Pill';

const meta = {
  title: 'Pill',
  component: Pill,
} satisfies Meta<typeof Pill>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { label: 'Open' },
};

export const Tones: Story = {
  render: () => (
    <View className="flex-row flex-wrap gap-2 p-4">
      <Pill label="Cream" tone="cream" />
      <Pill label="Leaf" tone="leaf" />
      <Pill label="Skin" tone="skin" />
      <Pill label="Outline" tone="outline" />
      <Pill label="Ink" tone="ink" />
    </View>
  ),
};

export const Sizes: Story = {
  render: () => (
    <View className="flex-row items-center gap-2 p-4">
      <Pill label="Small" size="sm" tone="leaf" />
      <Pill label="Medium" size="md" tone="leaf" />
    </View>
  ),
};

export const WithChildren: Story = {
  args: { tone: 'outline' },
  render: (args) => (
    <View className="p-4">
      <Pill {...args}>Custom children</Pill>
    </View>
  ),
};
