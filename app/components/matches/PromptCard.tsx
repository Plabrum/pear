import { Ionicons } from '@expo/vector-icons';

import { View, Text, Pressable } from '@/lib/tw';
import { colors } from '@/constants/theme';

type PromptCardProps = {
  question: string | null;
  answer: string;
  sent: boolean;
  onOpen: () => void;
};

export function PromptCard({ question, answer, sent, onOpen }: PromptCardProps) {
  return (
    <View
      className="bg-surface border border-border"
      style={{
        borderRadius: 18,
        padding: 14,
      }}
    >
      {question != null && (
        <Text
          className="text-ink-dim"
          style={{
            fontSize: 10.5,
            textTransform: 'uppercase',
            letterSpacing: 1.4,
            marginBottom: 4,
            fontWeight: '700',
          }}
        >
          {question}
        </Text>
      )}
      <Text
        className="text-ink"
        style={{
          fontFamily: 'DMSerifDisplay',
          fontSize: 19,
          lineHeight: 24,
          letterSpacing: -0.3,
        }}
      >
        “{answer}”
      </Text>

      <View style={{ marginTop: 10 }}>
        {sent ? (
          <View className="flex-row items-center gap-1.5">
            <Ionicons name="checkmark" size={14} color={colors.leaf} />
            <Text className="text-primary" style={{ fontSize: 12.5, fontWeight: '600' }}>
              Reply sent
            </Text>
          </View>
        ) : (
          <Pressable onPress={onOpen} hitSlop={6}>
            <Text className="text-primary" style={{ fontSize: 13, fontWeight: '600' }}>
              Reply to this prompt →
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
