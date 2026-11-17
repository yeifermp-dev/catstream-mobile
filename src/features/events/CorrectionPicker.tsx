import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../../theme';
import { STATUS_CHOICES, type CorrectionChoice } from './correction';

export function CorrectionPicker({
  labels,
  choice,
  onSelect,
}: {
  labels: readonly string[];
  choice: CorrectionChoice | null;
  onSelect: (choice: CorrectionChoice) => void;
}) {
  return (
    <>
      <Text style={styles.kicker}>Correct the label</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Correction" style={styles.choices}>
        {labels.length === 0 ? <Text style={styles.meta}>No labels returned.</Text> : null}
        {labels.map((label, index) => (
          <ChoiceButton
            key={`${label}-${index}`}
            testID={`choice-label-${index}`}
            title={label}
            selected={choice?.kind === 'label' && choice.label === label}
            onPress={() => onSelect({ kind: 'label', label })}
          />
        ))}
        {STATUS_CHOICES.map((extra) => (
          <ChoiceButton
            key={extra.kind}
            testID={`choice-${extra.kind}`}
            title={extra.title}
            selected={choice?.kind === extra.kind}
            onPress={() => onSelect({ kind: extra.kind })}
          />
        ))}
      </View>
    </>
  );
}

function ChoiceButton({
  testID,
  title,
  selected,
  onPress,
}: {
  testID: string;
  title: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.choice, selected ? styles.choiceSelected : null]}
    >
      <Text style={[styles.choiceText, selected ? styles.choiceTextSelected : null]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kicker: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  meta: {
    color: colors.muted,
    fontSize: 13,
  },
  choices: {
    gap: 8,
  },
  choice: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  choiceSelected: {
    borderColor: colors.food,
    backgroundColor: colors.surfaceRaised,
  },
  choiceText: {
    color: colors.text,
    fontSize: 16,
  },
  choiceTextSelected: {
    fontWeight: '700',
  },
});
