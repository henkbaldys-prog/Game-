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
import { signUp } from '../../services/auth/authService';
import { useAppState } from '../../store/AppState';
import { colors, radii, spacing, typography } from '../../theme/tokens';

export function SignupScreen() {
  const { setUser } = useAppState();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setLoading(true);
    setError(null);
    try {
      const user = await signUp(email.trim(), password, displayName.trim() || 'Commander');
      setUser(user);
      router.replace('/(app)/coach');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign up failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={['#07111F', '#05080F']} style={styles.root}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.inner}
      >
        <Text style={styles.brand}>Join the bay</Text>
        <Text style={styles.tagline}>Create your Game AI Coach profile.</Text>
        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="Display name"
            placeholderTextColor={colors.textDim}
            value={displayName}
            onChangeText={setDisplayName}
          />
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
              <Text style={styles.ctaText}>Create account</Text>
            )}
          </Pressable>
          <Link href="/(auth)/login" style={styles.link}>
            Back to sign in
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
    fontSize: 30,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  tagline: {
    fontFamily: typography.body,
    color: colors.textMuted,
    fontSize: 17,
    marginBottom: spacing.md,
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
  link: {
    textAlign: 'center',
    color: colors.cyanDim,
    fontFamily: typography.bodyBold,
    fontSize: 15,
  },
  error: { color: colors.danger, fontFamily: typography.body },
});
