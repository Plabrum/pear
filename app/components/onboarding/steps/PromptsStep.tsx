import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from '@/lib/tw';
import { cn } from '@/lib/cn';
import { Sprout } from '@/components/ui/Sprout';
import { colors } from '@/constants/theme';
import { useGetApiPromptTemplatesOnboardingSuspense } from '@/lib/api/generated/prompts/prompts';
import { addProfilePrompt } from '@/lib/api/actions';
import { toast } from 'sonner-native';
import { StepHeader } from '@/components/onboarding/chrome';

type AddedPrompt = { id: string; question: string; answer: string };

export function PromptsStep({ onContinue }: { onContinue: () => void }) {
  const { data: templates } = useGetApiPromptTemplatesOnboardingSuspense();
  const [added, setAdded] = useState<AddedPrompt[]>([]);
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const remainingTemplates = templates.filter((t) => !added.some((a) => a.id === t.id));
  const activeTemplate = templates.find((t) => t.id === activeTemplateId) ?? null;

  async function saveAnswer() {
    const trimmed = draft.trim();
    if (!activeTemplate || !trimmed) return;
    setSubmitting(true);
    try {
      await addProfilePrompt({ promptTemplateId: activeTemplate.id, answer: trimmed });
      setAdded((prev) => [
        ...prev,
        { id: activeTemplate.id, question: activeTemplate.question, answer: trimmed },
      ]);
      setActiveTemplateId(null);
      setDraft('');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to save prompt');
    } finally {
      setSubmitting(false);
    }
  }

  const slots = Array.from({ length: 3 }, (_, i) => added[i] ?? null);
  const canContinue = added.length >= 1;

  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1"
        contentContainerClassName="pb-4"
        keyboardShouldPersistTaps="handled"
      >
        <StepHeader
          kicker="Step 3 · Sound like you"
          title="Pick"
          accent="three prompts"
          sub="The good ones reveal something specific. Skip the bumper-sticker answers."
        />
        <View className="mt-5" style={{ gap: 10 }}>
          {slots.map((slot, i) => (
            <View
              key={i}
              className={cn(
                'bg-surface rounded-2xl px-3.5 py-3 border',
                slot ? 'border-primary/30' : 'border-border'
              )}
              style={{ gap: 4 }}
            >
              <View className="flex-row items-center justify-between">
                <Text
                  className="font-mono text-foreground-subtle uppercase"
                  style={{ fontSize: 10, letterSpacing: 1.4 }}
                >
                  {slot ? slot.question : `Prompt ${i + 1}`}
                </Text>
                {slot ? (
                  <Text className="text-primary" style={{ fontSize: 14 }}>
                    ✓
                  </Text>
                ) : null}
              </View>
              <Text
                className={cn(
                  'font-serif',
                  slot ? 'text-foreground' : 'text-foreground-subtle italic'
                )}
                style={{ fontSize: 16, lineHeight: 21 }}
              >
                {slot ? `"${slot.answer}"` : 'Tap to answer'}
              </Text>
            </View>
          ))}
          <Pressable
            onPress={() => {
              const next = remainingTemplates[0];
              if (next) setActiveTemplateId(next.id);
            }}
            disabled={remainingTemplates.length === 0 || added.length >= 3}
            className={cn(
              'rounded-2xl border-[1.5px] border-dashed border-border py-3.5 flex-row items-center justify-center',
              (remainingTemplates.length === 0 || added.length >= 3) && 'opacity-40'
            )}
          >
            <Text className="text-foreground-muted text-[13.5px] font-semibold">
              + Browse all prompts
            </Text>
          </Pressable>
        </View>

        {activeTemplate ? (
          <View className="mt-4 bg-surface rounded-2xl border border-border p-4">
            <Text className="text-sm text-foreground-muted mb-2">{activeTemplate.question}</Text>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Your answer..."
              placeholderTextColor={colors.inkGhost}
              multiline
              autoFocus
              className="min-h-20 bg-background rounded-xl border border-border px-3.5 py-3 text-base text-foreground"
              style={{ textAlignVertical: 'top' }}
            />
            <View className="flex-row mt-3" style={{ gap: 8 }}>
              <Sprout
                size="sm"
                variant="secondary"
                onPress={() => {
                  setActiveTemplateId(null);
                  setDraft('');
                }}
              >
                Cancel
              </Sprout>
              <Sprout size="sm" onPress={saveAnswer} disabled={!draft.trim()} loading={submitting}>
                Save
              </Sprout>
            </View>
          </View>
        ) : null}
      </ScrollView>
      <Sprout block size="md" onPress={onContinue} disabled={!canContinue}>
        Continue
      </Sprout>
    </View>
  );
}
