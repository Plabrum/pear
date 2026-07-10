import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { action } from 'storybook/actions';
import { View } from '@/lib/tw';
import { Button } from './Button';
import { NoteModal } from './NoteModal';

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
  title: 'Overlays/NoteModal',
  component: NoteModal,
} satisfies Meta<typeof NoteModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    visible: true,
    daterFirstName: 'Jess',
    subjectName: 'Sam',
    onSend: action('onSend'),
    onDismiss: action('onDismiss'),
  },
  render: () => (
    <Toggle label="Open NoteModal">
      {(close) => (
        <NoteModal
          visible
          daterFirstName="Jess"
          subjectName="Sam"
          onSend={(note) => {
            action('onSend')(note);
            close();
          }}
          onDismiss={() => {
            action('onDismiss')();
            close();
          }}
        />
      )}
    </Toggle>
  ),
};
