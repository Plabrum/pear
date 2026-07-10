import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { action } from 'storybook/actions';
import { View } from '@/lib/tw';
import { Button } from './Button';
import { Dialog } from './Dialog';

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
  title: 'Overlays/Dialog',
  component: Dialog,
} satisfies Meta<typeof Dialog>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { visible: true, onClose: action('onClose') },
  render: () => (
    <Toggle label="Open Dialog">
      {(close) => (
        <Dialog
          visible
          onClose={() => {
            action('onClose')();
            close();
          }}
          onShow={action('onShow')}
          title="Remove wingperson?"
          body="They'll lose access to swipe on your behalf."
          actions={[
            { label: 'Remove', onPress: action('onConfirm') },
            {
              label: 'Cancel',
              variant: 'secondary',
              onPress: () => {
                action('onCancel')();
                close();
              },
            },
          ]}
        />
      )}
    </Toggle>
  ),
};

export const Destructive: Story = {
  args: { visible: true, onClose: action('onClose') },
  render: () => (
    <Toggle label="Open Dialog (destructive)">
      {(close) => (
        <Dialog
          visible
          tone="danger"
          onClose={() => {
            action('onClose')();
            close();
          }}
          onShow={action('onShow')}
          title="Delete this photo?"
          body="This can't be undone."
          actions={[
            { label: 'Delete', onPress: action('onConfirm') },
            {
              label: 'Cancel',
              variant: 'secondary',
              onPress: () => {
                action('onCancel')();
                close();
              },
            },
          ]}
        />
      )}
    </Toggle>
  ),
};
