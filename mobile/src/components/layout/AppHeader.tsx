import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, typography } from '../../theme/tokens';

type Props = {
  title: string;
  onMenuPress: () => void;
  rightSlot?: React.ReactNode;
};

export function AppHeader({ title, onMenuPress, rightSlot }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
      <Pressable onPress={onMenuPress} hitSlop={12} style={styles.iconBtn}>
        <Ionicons name="menu" size={24} color={colors.cyan} />
      </Pressable>
      <View style={styles.center}>
        <View style={styles.liveDot} />
        <Text style={styles.title}>{title}</Text>
      </View>
      <View style={styles.right}>{rightSlot ?? <View style={{ width: 26 }} />}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingBottom: 10,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.cyan,
  },
  title: {
    fontFamily: typography.brand,
    color: colors.text,
    fontSize: 14,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  right: {
    minWidth: 40,
    alignItems: 'flex-end',
  },
});
