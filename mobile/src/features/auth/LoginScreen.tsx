import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Link, router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { continueAsGuest, signIn } from '../../services/auth/authService';
import { useAppState } from '../../store/AppState';
import { colors, radii, spacing, typography } from '../../theme/tokens';
import { appConfig } from '../../config/env';

export function LoginScreen() {
  const { setUser } = useAppState();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setLoading(true);
    setError(null);
    try {
      const user = await signIn(email.trim(), password);
      setUser(user);
      router.replace('/(app)/coach');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  const guest = () => {
    setUser(continueAsGuest());
    router.replace('/(app)/coach');
  };

  return (
    <LinearGradient colors={['#07111F', '#05080F', '#0A1A22']} style={styles.root}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.inner}
      >
        <Text style={styles.brand}>Game AI Coach</Text>
        <Text style={styles.tagline}>Your Jarvis-like teammate for every match.</Text>

        <View style={styles.form}>
          <TextInput
            style={styles.input}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="Email"
            placeholderTextColor={colors.textDim}
            value={email}
            onChangeText={setEmail}
          />
          <TextInput
            style={styles.input}
            secureTextEntry
            placeholder="Password"
            placeholderTextColor={colors.textDim}
            value={password}
            onChangeText={setPassword}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Pressable style={styles.cta} onPress={submit} disabled={loading}>
            {loading ? (
              <ActivityIndicator color={colors.bg} />
            ) : (
              <Text style={styles.ctaText}>Enter coach bay</Text>
            )}
          </Pressable>
          <Pressable style={styles.ghost} onPress={guest}>
            <Text style={styles.ghostText}>
              Continue as guest{appConfig.isDemoMode ? ' (demo mode)' : ''}
            </Text>
          </Pressable>
          <Link href="/(auth)/signup" style={styles.link}>
            Create account
          </Link>
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  inner: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  brand: {
    fontFamily: typography.brand,
    color: colors.cyan,
    fontSize: 34,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  tagline: {
    fontFamily: typography.body,
    color: colors.textMuted,
    fontSize: 18,
    marginBottom: spacing.lg,
  },
  form: { gap: spacing.md },
  input: {
    height: 52,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgElevated,
    color: colors.text,
    paddingHorizontal: spacing.md,
    fontFamily: typography.body,
    fontSize: 16,
  },
  cta: {
    height: 52,
    borderRadius: radii.md,
    backgroundColor: colors.cyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    fontFamily: typography.bodyBold,
    color: colors.bg,
    fontSize: 17,
  },
  ghost: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  ghostText: {
    fontFamily: typography.body,
    color: colors.textMuted,
    fontSize: 15,
  },
  link: {
    textAlign: 'center',
    color: colors.cyanDim,
    fontFamily: typography.bodyBold,
    fontSize: 15,
  },
  error: {
    color: colors.danger,
    fontFamily: typography.body,
  },
});
