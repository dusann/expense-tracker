import { Modal, StyleSheet, Text, View } from 'react-native';

import { useI18n } from '@expense-tracker/core/i18n';
import { colors, space, type } from '@expense-tracker/core/theme/tokens';

import { PrimaryButton, SecondaryButton } from './Button';
import { Sheet } from './Sheet';

type Props = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/** For the rare action that can't be undone (restore). Everything else uses Undo instead. */
export function ConfirmSheet({
  visible,
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}: Props) {
  const { t } = useI18n();
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onCancel}>
      <Sheet title={title} onClose={onCancel}>
        <View style={styles.body}>
          <Text style={styles.message}>{message}</Text>
          <PrimaryButton label={confirmLabel} onPress={onConfirm} />
          <SecondaryButton label={t('common.cancel')} onPress={onCancel} />
        </View>
      </Sheet>
    </Modal>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.md },
  message: { ...type.input, color: colors.textSecondary, marginBottom: space.sm },
});
