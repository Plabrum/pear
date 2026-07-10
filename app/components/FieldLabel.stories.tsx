import type { Meta, StoryObj } from '@storybook/react-native';
import { FieldLabel } from './FieldLabel';

const meta = {
  title: 'FieldLabel',
  component: FieldLabel,
} satisfies Meta<typeof FieldLabel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { children: 'First name' },
};
