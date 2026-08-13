import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../theme/tokens';

type Props = {
  title: string;
  onMenuPress: () => void;
  rightSlot?: React.ReactNode;
};

export function AppHeader({ title, onMenuPress, rightSlot }: Props) {
  return (
    <View style={styles.header}>
      <Pressable onPress={onMenuPress} hitSlop={12} style={styles.iconBtn}>
        <Ionicons name="menu" size={26} color={colors.cyan} />
      </Pressable>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.right}>{rightSlot ?? <View style={{ width: 26 }} />}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 56,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: typography.brand,
    color: colors.text,
    fontSize: 16,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  right: {
    minWidth: 40,
    alignItems: 'flex-end',
  },
});
