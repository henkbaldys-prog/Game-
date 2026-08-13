import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useNavigation } from 'expo-router';
import { DrawerActions } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { AppHeader } from '../../components/layout/AppHeader';
import { HudBackground } from '../../components/layout/HudBackground';
import { Body, EmptyState, Muted, Panel, Title } from '../../components/ui/Primitives';
import { analyzeScreenshot, type VisionAnalysis } from '../../services/vision/analyzeScreenshot';
import { useAppState } from '../../store/AppState';
import { colors, radii, spacing, typography } from '../../theme/tokens';

export function AnalyzerScreen() {
  const navigation = useNavigation();
  const { activeGameSlug } = useAppState();
  const [uri, setUri] = useState<string | null>(null);
  const [base64, setBase64] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VisionAnalysis | null>(null);

  const pick = async () => {
    setError(null);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError('Photo library permission is required.');
      return;
    }
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
      base64: true,
    });
    if (picked.canceled || !picked.assets[0]) return;
    setUri(picked.assets[0].uri);
    setBase64(picked.assets[0].base64 ?? null);
    setResult(null);
  };

  const analyze = async () => {
    if (!base64) {
      setError('Choose a screenshot first.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const analysis = await analyzeScreenshot({
        gameSlug: activeGameSlug,
        imageBase64: base64,
        goal: 'Analyze weapons, equipment, inventory, stats, enemies, maps, and resources.',
      });
      setResult(analysis);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Analysis failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <HudBackground>
      <AppHeader
        title="Screenshot Analyzer"
        onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <Title style={styles.heading}>See what I see</Title>
        <Muted>
          Upload a game screenshot. I will analyze weapons, gear, inventory, enemies, and
          resources using verified knowledge.
        </Muted>

        <Pressable style={styles.upload} onPress={pick}>
          {uri ? (
            <Image source={{ uri }} style={styles.preview} />
          ) : (
            <View style={styles.uploadEmpty}>
              <Ionicons name="image-outline" size={36} color={colors.cyan} />
              <Text style={styles.uploadText}>Tap to upload screenshot</Text>
            </View>
          )}
        </Pressable>

        <Pressable
          style={[styles.cta, (!base64 || loading) && styles.ctaDisabled]}
          disabled={!base64 || loading}
          onPress={analyze}
        >
          {loading ? (
            <View style={styles.analyzing}>
              <Text style={styles.analyzingLabel}>Scanning screenshot…</Text>
              <ActivityIndicator color={colors.bg} />
            </View>
          ) : (
            <Text style={styles.ctaText}>Analyze screenshot</Text>
          )}
        </Pressable>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {!result && !loading ? (
          <EmptyState
            title="No analysis yet"
            subtitle="Drop a loadout or map shot and I will turn it into actionable advice."
          />
        ) : null}

        {result ? (
          <Panel style={styles.result}>
            <Body style={styles.summary}>{result.summary}</Body>
            <Text style={styles.section}>Findings</Text>
            {result.findings.map((f) => (
              <Text key={f} style={styles.bullet}>
                • {f}
              </Text>
            ))}
            <Text style={styles.section}>Recommended changes</Text>
            {result.recommendations.map((r, i) => (
              <Text key={r} style={styles.bullet}>
                {i + 1}. {r}
              </Text>
            ))}
            {result.citations.length ? (
              <Muted style={{ marginTop: spacing.md }}>
                Sources: {result.citations.map((c) => c.title).join(', ')}
              </Muted>
            ) : null}
          </Panel>
        ) : null}
      </ScrollView>
    </HudBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
    flexGrow: 1,
  },
  heading: {
    fontSize: 26,
  },
  upload: {
    height: 220,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    overflow: 'hidden',
    backgroundColor: colors.bgElevated,
  },
  uploadEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  uploadText: {
    fontFamily: typography.body,
    color: colors.textMuted,
    fontSize: 16,
  },
  preview: {
    width: '100%',
    height: '100%',
  },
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
    letterSpacing: 0.4,
  },
  analyzing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  analyzingLabel: {
    fontFamily: typography.bodyBold,
    color: colors.bg,
    fontSize: 15,
  },
  result: { gap: spacing.sm },
  summary: { fontSize: 18 },
  section: {
    marginTop: spacing.sm,
    fontFamily: typography.brandRegular,
    color: colors.cyan,
    fontSize: 13,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  bullet: {
    fontFamily: typography.body,
    color: colors.text,
    fontSize: 16,
    lineHeight: 24,
  },
  error: {
    color: colors.danger,
    fontFamily: typography.body,
  },
});
