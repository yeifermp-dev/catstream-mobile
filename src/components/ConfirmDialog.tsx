import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, space } from '../theme';

/**
 * Cross-platform confirmation. Alert.alert buttons are not available on web,
 * so this overlay is the dialog on web and native.
 */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  busy = false,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!visible) return null;

  return (
    <View style={styles.backdrop} accessibilityRole="alert" testID="confirm-dialog">
      <View style={styles.card}>
        <Text style={styles.title}>{title}</Text>
        <Text testID="confirm-dialog-message" style={styles.message}>
          {message}
        </Text>
        <View style={styles.actions}>
          <Pressable
            testID="confirm-dialog-cancel"
            accessibilityRole="button"
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={onCancel}
            style={styles.cancel}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
          <Pressable
            testID="confirm-dialog-confirm"
            accessibilityRole="button"
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={onConfirm}
            style={[styles.confirm, busy ? styles.confirmBusy : null]}
          >
            <Text style={styles.confirmText}>{busy ? 'Deleting…' : confirmLabel}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.screen,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 18,
    gap: 12,
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  message: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 21,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  cancel: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  cancelText: {
    color: colors.text,
    fontWeight: '600',
  },
  confirm: {
    backgroundColor: colors.danger,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  confirmBusy: {
    opacity: 0.6,
  },
  confirmText: {
    color: colors.text,
    fontWeight: '700',
  },
});
