import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from '@/lib/tw';
import { PhotoRect } from './PhotoRect';

const PLACEHOLDER_URI = 'https://picsum.photos/seed/pear-photo/600/750';

const meta = {
  title: 'PhotoRect',
  component: PhotoRect,
} satisfies Meta<typeof PhotoRect>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { uri: PLACEHOLDER_URI },
  render: () => (
    <View style={{ width: 200, padding: 16 }}>
      <PhotoRect uri={PLACEHOLDER_URI} />
    </View>
  ),
};

export const Blurred: Story = {
  args: { uri: PLACEHOLDER_URI, blur: true },
  render: () => (
    <View style={{ width: 200, padding: 16 }}>
      <PhotoRect uri={PLACEHOLDER_URI} blur />
    </View>
  ),
};

export const Empty: Story = {
  args: { uri: null },
  render: () => (
    <View style={{ width: 200, padding: 16 }}>
      <PhotoRect uri={null} />
    </View>
  ),
};

export const SquareRatio: Story = {
  args: { uri: PLACEHOLDER_URI, ratio: 1 },
  render: () => (
    <View style={{ width: 200, padding: 16 }}>
      <PhotoRect uri={PLACEHOLDER_URI} ratio={1} />
    </View>
  ),
};
