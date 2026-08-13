import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from 'expo-router';
import { DrawerActions } from '@react-navigation/native';
import { AppHeader } from '../../components/layout/AppHeader';
import { HudBackground } from '../../components/layout/HudBackground';
import { Body, Muted, Panel, Title } from '../../components/ui/Primitives';
import { orchestrator } from '../../agents';
import { useAppState } from '../../store/AppState';
import { colors, radii, spacing, typography } from '../../theme/tokens';

export function CraftScreen() {
  const navigation = useNavigation();
  const { activeGameSlug, session, patchSession } = useAppState();
  const [goal, setGoal] = useState('Best use of my scrap alloy and primer caps');
  const [inventoryNotes, setInventoryNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const optimize = async () => {
    setLoading(true);
    setError(null);
    try {
      const message = [
        goal.trim(),
        inventoryNotes.trim() ? `Inventory notes: ${inventoryNotes.trim()}` : '',
        'Optimize crafting decisions, resource usage, what to farm next, and what not to waste.',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await orchestrator.handle({
        message,
        gameSlug: activeGameSlug,
        mode: 'craft',
        session,
        history: [],
      });
      if (response.sessionPatch) patchSession(response.sessionPatch);
      setResult(response.content);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Craft optimization failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <HudBackground>
      <AppHeader
        title="Craft Optimizer"
        onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <Title style={styles.heading}>Spend resources like a pro</Title>
        <Muted>
          Tell me your goal and what you have. I will calculate the efficient craft path — and
          stop you from wasting materials.
        </Muted>

        <Text style={styles.label}>Current goal</Text>
        <TextInput
          style={styles.input}
          value={goal}
          onChangeText={setGoal}
          placeholderTextColor={colors.textDim}
          placeholder="e.g. Beat Iron Hounds without wasting scrap"
          multiline
        />

        <Text style={styles.label}>Inventory / screenshot notes</Text>
        <TextInput
          style={[styles.input, styles.tall]}
          value={inventoryNotes}
          onChangeText={setInventoryNotes}
          placeholderTextColor={colors.textDim}
          placeholder="Materials, unlock timers, what you were about to craft…"
          multiline
        />

        <Pressable
          style={[styles.cta, loading && styles.ctaDisabled]}
          disabled={loading || !goal.trim()}
          onPress={optimize}
        >
          {loading ? (
            <View style={styles.busyRow}>
              <ActivityIndicator color={colors.bg} />
              <Text style={styles.busyText}>Calculating best path…</Text>
            </View>
          ) : (
            <Text style={styles.ctaText}>Optimize craft path</Text>
          )}
        </Pressable>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {result ? (
          <Panel>
            <Body style={{ fontSize: 17 }}>{result}</Body>
          </Panel>
        ) : (
          <View style={styles.placeholder}>
            <Muted style={{ textAlign: 'center' }}>
              Example outcome: “Do not craft this weapon yet. You are 12 minutes away from
              unlocking a stronger version.”
            </Muted>
          </View>
        )}
      </ScrollView>
    </HudBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  heading: { fontSize: 26 },
  label: {
    fontFamily: typography.brandRegular,
    color: colors.cyanMuted,
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  input: {
    minHeight: 52,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgElevated,
    color: colors.text,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontFamily: typography.body,
    fontSize: 16,
  },
  tall: { minHeight: 110, textAlignVertical: 'top' },
  cta: {
    height: 52,
    borderRadius: radii.md,
    backgroundColor: colors.cyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaDisabled: { opacity: 0.45 },
  ctaText: {
    fontFamily: typography.bodyBold,
    color: colors.bg,
    fontSize: 17,
  },
  busyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  busyText: {
    fontFamily: typography.bodyBold,
    color: colors.bg,
    fontSize: 15,
  },
  error: { color: colors.danger, fontFamily: typography.body },
  placeholder: {
    paddingVertical: spacing.xl,
  },
});
