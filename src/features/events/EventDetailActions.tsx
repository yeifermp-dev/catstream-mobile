import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ConfirmDialog } from '../../components/ConfirmDialog';
import { colors, space } from '../../theme';

export function EventDetailActions({
  saved,
  submitError,
  submitting,
  deleting,
  canSubmit,
  confirmingDelete,
  onAskDelete,
  onCancelDelete,
  onConfirmDelete,
  onSubmit,
}: {
  saved: boolean;
  submitError: string | null;
  submitting: boolean;
  deleting: boolean;
  canSubmit: boolean;
  confirmingDelete: boolean;
  onAskDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
  onSubmit: () => void;
}) {
  const locked = deleting || submitting;
  return (
    <>
      <View style={styles.footer}>
        {saved ? (
          <Text testID="correction-success" style={styles.success}>
            Correction saved.
          </Text>
        ) : null}
        {submitError ? (
          <Text testID="correction-error" style={styles.error}>
            {submitError}
          </Text>
        ) : null}
        <Pressable
          testID="delete-event"
          accessibilityRole="button"
          accessibilityLabel="Delete event"
          accessibilityState={{ disabled: locked }}
          disabled={locked}
          onPress={onAskDelete}
          style={[styles.delete, locked ? styles.submitDisabled : null]}
        >
          <Text style={styles.deleteText}>{deleting ? 'Deleting…' : 'Delete event'}</Text>
        </Pressable>
        <Pressable
          testID="correction-submit"
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSubmit }}
          disabled={!canSubmit}
          onPress={onSubmit}
          style={[styles.submit, canSubmit ? null : styles.submitDisabled]}
        >
          <Text style={[styles.submitText, canSubmit ? null : styles.submitTextDisabled]}>
            {submitting ? 'Submitting…' : 'Submit'}
          </Text>
        </Pressable>
      </View>
      <ConfirmDialog
        visible={confirmingDelete}
        title="Delete event"
        message="Delete this event? This can't be undone."
        confirmLabel="Delete"
        busy={deleting}
        onCancel={onCancelDelete}
        onConfirm={onConfirmDelete}
      />
    </>
  );
}

const styles = StyleSheet.create({
  footer: {
    paddingHorizontal: space.screen,
    paddingTop: 8,
    paddingBottom: 16,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  success: {
    color: colors.online,
    fontSize: 15,
    fontWeight: '600',
  },
  error: {
    color: colors.danger,
    fontSize: 15,
  },
  submit: {
    backgroundColor: colors.food,
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 14,
  },
  submitDisabled: {
    backgroundColor: colors.surfaceRaised,
  },
  submitText: {
    color: colors.bg,
    fontSize: 16,
    fontWeight: '700',
  },
  submitTextDisabled: {
    color: colors.muted,
  },
  delete: {
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 12,
  },
  deleteText: {
    color: colors.danger,
    fontSize: 16,
    fontWeight: '700',
  },
});
