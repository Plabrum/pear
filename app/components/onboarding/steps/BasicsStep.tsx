import { useState } from 'react';
import { z } from 'zod';
import { ScrollView, TextInput, View } from '@/lib/tw';
import { cn } from '@/lib/cn';
import { Sprout } from '@/components/ui/Sprout';
import DateInput from '@/components/ui/DateInput';
import { createForm, RootError, useFormSubmit } from '@/lib/forms';
import { GENDERS } from '@/constants/enums';
import { colors } from '@/constants/theme';
import { updateMyProfile, createDatingProfile, switchToWinger } from '@/lib/api/actions';
import { useAuth } from '@/context/auth';
import type { Database } from '@/types/database';
import { ChipRow, MonoLabel, StepHeader } from '@/components/onboarding/chrome';

type Role = Database['public']['Enums']['user_role'];
type Gender = Database['public']['Enums']['gender'];

const PRONOUNS = ['she/her', 'he/him', 'they/them'] as const;

const basicsSchema = z.object({
  chosenName: z.string().min(1, 'Enter your name'),
  dateOfBirth: z.date({ message: 'Pick a date' }),
  gender: z.enum(GENDERS),
});
const basicsForm = createForm(basicsSchema);

export function BasicsStep({
  role,
  defaultPhoneNumber,
  onComplete,
}: {
  role: Role;
  defaultPhoneNumber: string;
  onComplete: (newDpId: string | null) => void;
}) {
  const [pronouns, setPronouns] = useState<string | null>(null);
  const { userId } = useAuth();

  return (
    <basicsForm.Form
      defaultValues={{ chosenName: '', dateOfBirth: undefined, gender: undefined }}
      onSubmit={async (v) => {
        // The profile already exists (created at auth); update it by its id,
        // which is the caller's userId.
        await updateMyProfile(userId, {
          chosenName: v.chosenName.trim(),
          dateOfBirth: v.dateOfBirth.toISOString().split('T')[0],
          phoneNumber: defaultPhoneNumber.trim() || null,
          gender: v.gender,
        });
        if (role !== 'dater') {
          // Role starts at DATER; a winger flips it through the transition action.
          await switchToWinger(userId);
          onComplete(null);
          return;
        }
        const dp = await createDatingProfile({
          city: 'Boston',
          ageFrom: 18,
          interestedGender: [],
          religion: 'Prefer not to say',
          interests: [],
          datingStatus: 'open',
        });
        onComplete(dp.created_id ?? null);
      }}
    >
      <ScrollView
        className="flex-1"
        contentContainerClassName="pb-4"
        keyboardShouldPersistTaps="handled"
      >
        <StepHeader
          kicker="Step 1 · The basics"
          title="Tell us about"
          accent="yourself"
          sub="Just the basics first."
        />
        <View className="mt-[22px]" style={{ gap: 14 }}>
          <View>
            <MonoLabel>First name</MonoLabel>
            <basicsForm.Field
              name="chosenName"
              render={({ value, onChange, invalid }) => (
                <TextInput
                  value={value ?? ''}
                  onChangeText={onChange}
                  autoCapitalize="words"
                  placeholder="Your first name"
                  placeholderTextColor={colors.inkGhost}
                  className={cn(
                    'bg-surface rounded-[14px] border-[1.5px] px-4 py-[14px] font-serif text-foreground',
                    invalid ? 'border-destructive' : 'border-primary'
                  )}
                  style={{ fontSize: 22 }}
                />
              )}
            />
          </View>
          <View>
            <MonoLabel>Birthday</MonoLabel>
            <basicsForm.Field
              name="dateOfBirth"
              render={({ value, onChange }) => <DateInput value={value} onChange={onChange} />}
            />
          </View>
          <View>
            <MonoLabel>Pronouns</MonoLabel>
            <ChipRow options={PRONOUNS} value={pronouns} onChange={setPronouns} />
          </View>
          <View>
            <MonoLabel>Gender</MonoLabel>
            <basicsForm.Field
              name="gender"
              render={({ value, onChange }) => (
                <ChipRow
                  options={GENDERS}
                  value={(value as Gender) ?? null}
                  onChange={(g) => onChange(g)}
                />
              )}
            />
          </View>
        </View>
        <RootError />
      </ScrollView>
      <BasicsCta />
    </basicsForm.Form>
  );
}

function BasicsCta() {
  const { submit, isValid, isSubmitting } = useFormSubmit();
  return (
    <Sprout block size="md" onPress={submit} disabled={!isValid} loading={isSubmitting}>
      Continue
    </Sprout>
  );
}
