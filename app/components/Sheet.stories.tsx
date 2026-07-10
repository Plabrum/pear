// Sheet — the shared bottom slide-up overlay primitive that the former FullSheet
// and NoteModal (both deleted — see lib/forms/typed-form.tsx's FormFullSheet /
// features/profile/AddPromptModal.tsx, and wingswipe.tsx / features/friends/[id]/scout.tsx,
// for the Sheet-based replacements) consolidate onto. See STORYBOOK.md and
// Dialog.stories.tsx for the other remaining overlay.
import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { action } from 'storybook/actions';
import { View, Text } from '@/lib/tw';
import { Button } from './Button';
import { Sheet } from './Sheet';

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
  title: 'Overlays/Sheet',
  component: Sheet,
} satisfies Meta<typeof Sheet>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { visible: true, onClose: action('onClose') },
  render: () => (
    <Toggle label="Open Sheet">
      {(close) => (
        <Sheet
          visible
          onClose={() => {
            action('onClose')();
            close();
          }}
          title="Add a note"
          subtitle="Only you and the dater can see this."
        >
          <Text className="text-foreground">Sheet body content goes here.</Text>
        </Sheet>
      )}
    </Toggle>
  ),
};

export const WithFooter: Story = {
  args: { visible: true, onClose: action('onClose') },
  render: () => (
    <Toggle label="Open Sheet (with footer)">
      {(close) => (
        <Sheet
          visible
          onClose={() => {
            action('onClose')();
            close();
          }}
          title="Forward to"
          footer={<Button onPress={action('onSubmit')}>Send</Button>}
        >
          <Text className="text-foreground">Scrollable body content.</Text>
        </Sheet>
      )}
    </Toggle>
  ),
};

export const NonDismissable: Story = {
  args: { visible: true, onClose: action('onClose') },
  render: () => (
    <Toggle label="Open Sheet (non-dismissable)">
      {(close) => (
        <Sheet
          visible
          dismissable={false}
          onClose={() => {
            action('onClose')();
            close();
          }}
          title="Finish setup"
        >
          <Text className="text-foreground">No close button, no tap-scrim, no swipe-down.</Text>
        </Sheet>
      )}
    </Toggle>
  ),
};

export const FullSize: Story = {
  args: { visible: true, onClose: action('onClose') },
  render: () => (
    <Toggle label="Open Sheet (size=full)">
      {(close) => (
        <Sheet
          visible
          size="full"
          onClose={() => {
            action('onClose')();
            close();
          }}
          title="All wingpeople"
        >
          <Text className="text-foreground">Tall, scrollable rounded card (90% height).</Text>
        </Sheet>
      )}
    </Toggle>
  ),
};

export const FullBleed: Story = {
  args: { visible: true, onClose: action('onClose') },
  render: () => (
    <Toggle label="Open Sheet (size=fullBleed, onBack+step — former FullSheet)">
      {(close) => (
        <Sheet
          visible
          size="fullBleed"
          step="Step 1 of 2"
          title="Pick a prompt"
          onBack={() => {
            action('onBack')();
            close();
          }}
          onClose={() => {
            action('onClose')();
            close();
          }}
        >
          <Text className="text-foreground">
            Edge-to-edge, no rounded corners, no backdrop, no swipe-down handle — leading
            back-chevron + step counter instead. Matches the former FullSheet exactly.
          </Text>
        </Sheet>
      )}
    </Toggle>
  ),
};
