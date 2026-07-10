import type { Meta, StoryObj } from '@storybook/react-native';
import { Text } from '@/lib/tw';
import { Card } from './Card';

const meta = {
  title: 'Card',
  component: Card,
} satisfies Meta<typeof Card>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    children: <Text className="text-foreground p-4">Card content goes here.</Text>,
  },
};

export const CustomStyle: Story = {
  args: {
    className: 'bg-surface-muted rounded-[26px]',
    children: <Text className="text-foreground p-6">A card with an overridden className.</Text>,
  },
};
