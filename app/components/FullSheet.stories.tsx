import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { action } from 'storybook/actions';
import { View, Text } from '@/lib/tw';
import { Button } from './Button';
import { FullSheet } from './FullSheet';

function Toggle({
  label,
  children,
}: {
  label: string;
  children: (close: () => void) => React.ReactNode;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <View className="p-4">
      <Button onPress={() => setVisible(true)}>{label}</Button>
      {visible ? children(() => setVisible(false)) : null}
    </View>
  );
}

const meta = {
  title: 'Overlays/FullSheet',
  component: FullSheet,
} satisfies Meta<typeof FullSheet>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { visible: true, onClose: action('onClose') },
  render: () => (
    <Toggle label="Open FullSheet">
      {(close) => (
        <FullSheet
          visible
          onClose={() => {
            action('onClose')();
            close();
          }}
          onShow={action('onShow')}
          title="Tell us about yourself"
        >
          <Text className="text-foreground">Full-screen form body content goes here.</Text>
        </FullSheet>
      )}
    </Toggle>
  ),
};

export const WithStep: Story = {
  args: { visible: true, onClose: action('onClose') },
  render: () => (
    <Toggle label="Open FullSheet (with step)">
      {(close) => (
        <FullSheet
          visible
          onClose={() => {
            action('onClose')();
            close();
          }}
          onBack={action('onBack')}
          onShow={action('onShow')}
          title="What are you looking for?"
          step="Step 2 of 3"
        >
          <Text className="text-foreground">Body content with a step counter in the header.</Text>
        </FullSheet>
      )}
    </Toggle>
  ),
};

export const WithFooter: Story = {
  args: { visible: true, onClose: action('onClose') },
  render: () => (
    <Toggle label="Open FullSheet (with footer)">
      {(close) => (
        <FullSheet
          visible
          onClose={() => {
            action('onClose')();
            close();
          }}
          onShow={action('onShow')}
          title="Add a prompt"
          footer={<Button onPress={action('onSubmit')}>Continue</Button>}
        >
          <Text className="text-foreground">
            Scrollable body content above a sticky footer CTA.
          </Text>
        </FullSheet>
      )}
    </Toggle>
  ),
};
