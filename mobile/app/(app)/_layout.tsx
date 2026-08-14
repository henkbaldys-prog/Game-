import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Drawer } from 'expo-router/drawer';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, usePathname } from 'expo-router';
import { signOut } from '../../src/services/auth/authService';
import { useAppState } from '../../src/store/AppState';
import { colors, spacing, typography } from '../../src/theme/tokens';
import { getGame } from '../../src/games';

function CustomDrawerContent(props: { closeDrawer: () => void }) {
  const insets = useSafeAreaInsets();
  const { user, activeGameSlug, signOutLocal } = useAppState();
  const game = getGame(activeGameSlug).config;
  const pathname = usePathname();

  const items = [
    { label: 'AI Coach', icon: 'chatbubbles-outline' as const, href: '/(app)/coach' },
    { label: 'Screenshot Analyzer', icon: 'scan-outline' as const, href: '/(app)/analyzer' },
    { label: 'Craft Optimizer', icon: 'construct-outline' as const, href: '/(app)/craft' },
  ];

  return (
    <View style={[styles.drawer, { paddingTop: insets.top + spacing.md }]}>
      <Text style={styles.brand}>Game AI Coach</Text>
      <Text style={styles.meta}>
        {user?.displayName ?? 'Commander'} · {game.name}
      </Text>

      <View style={styles.nav}>
        {items.map((item) => {
          const active = pathname.includes(item.href.split('/').pop() ?? '');
          return (
            <Pressable
              key={item.href}
              style={[styles.navItem, active && styles.navItemActive]}
              onPress={() => {
                props.closeDrawer();
                router.push(item.href as never);
              }}
            >
              <Ionicons name={item.icon} size={20} color={colors.cyan} />
              <Text style={styles.navLabel}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        style={styles.signOut}
        onPress={async () => {
          await signOut();
          signOutLocal();
          props.closeDrawer();
          router.replace('/(auth)/login');
        }}
      >
        <Ionicons name="log-out-outline" size={18} color={colors.textMuted} />
        <Text style={styles.signOutText}>Sign out</Text>
      </Pressable>
    </View>
  );
}

export default function AppDrawerLayout() {
  return (
    <Drawer
      drawerContent={(props) => (
        <CustomDrawerContent closeDrawer={() => props.navigation.closeDrawer()} />
      )}
      screenOptions={{
        headerShown: false,
        drawerType: 'front',
        drawerStyle: { backgroundColor: colors.bgElevated, width: 288 },
        overlayColor: colors.overlay,
      }}
    >
      <Drawer.Screen name="coach" options={{ title: 'AI Coach' }} />
      <Drawer.Screen name="analyzer" options={{ title: 'Screenshot Analyzer' }} />
      <Drawer.Screen name="craft" options={{ title: 'Craft Optimizer' }} />
    </Drawer>
  );
}

const styles = StyleSheet.create({
  drawer: {
    flex: 1,
    backgroundColor: colors.bgElevated,
    paddingHorizontal: spacing.lg,
  },
  brand: {
    fontFamily: typography.brand,
    color: colors.cyan,
    fontSize: 20,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  meta: {
    marginTop: spacing.xs,
    marginBottom: spacing.xl,
    fontFamily: typography.body,
    color: colors.textMuted,
    fontSize: 15,
  },
  nav: { gap: spacing.sm, flex: 1 },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  navItemActive: {
    borderBottomColor: colors.borderStrong,
  },
  navLabel: {
    fontFamily: typography.bodyBold,
    color: colors.text,
    fontSize: 17,
  },
  signOut: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    marginBottom: spacing.lg,
  },
  signOutText: {
    fontFamily: typography.body,
    color: colors.textMuted,
    fontSize: 15,
  },
});
