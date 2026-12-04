import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ImageBackground, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { webMotion } from '@/components/ui/webMotion';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { supabase } from '@/data/supabase/client';
import { LanguagePicker } from '@/features/settings/LanguagePicker';
import { useLayoutMode } from '@/layout/useLayoutMode';
import { colors, spacing } from '@/theme';

type Mode = 'signIn' | 'signUp';

export function AuthScreen({ onAuthenticated }: { onAuthenticated: () => void }) {
  const { t } = useTranslation();
  const { isMobile } = useLayoutMode();
  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError(null);
    setInfo(null);
    const trimmed = email.trim();
    if (!trimmed || password.length < 6) {
      setError(t('auth.invalidCredentials'));
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signIn') {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: trimmed,
          password,
        });
        if (signInError) {
          setError(signInError.message);
          return;
        }
        onAuthenticated();
        return;
      }

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: trimmed,
        password,
      });
      if (signUpError) {
        const already =
          /already|registered|exists/i.test(signUpError.message) ||
          signUpError.code === 'user_already_exists';
        setError(already ? t('auth.accountExists') : signUpError.message);
        if (already) {
          setMode('signIn');
        }
        return;
      }
      if (data.session) {
        onAuthenticated();
        return;
      }

      // Duplicate emails often return no session (and empty identities). Detect without staying signed in.
      const emptyIdentities = !data.user?.identities?.length;
      const { data: signedIn } = await supabase.auth.signInWithPassword({
        email: trimmed,
        password,
      });
      if (signedIn.session) {
        await supabase.auth.signOut();
        setError(t('auth.accountExists'));
        setMode('signIn');
        return;
      }
      if (emptyIdentities || data.user) {
        setError(t('auth.accountExists'));
        setMode('signIn');
        return;
      }
      setInfo(t('auth.checkEmail'));
    } catch {
      setError(t('auth.connectionError'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.page}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
        <View style={[styles.frame, isMobile ? styles.mobileFrame : styles.wideFrame]}>
          <ImageBackground
            {...webMotion.hero}
            accessible={false}
            source={require('../../../assets/journey-dawn.jpg')}
            resizeMode="cover"
            imageStyle={styles.coverImage}
            style={[styles.art, isMobile ? styles.mobileArt : styles.wideArt]}
          >
            <View style={styles.brand}>
              <Ionicons name="compass-outline" color={colors.goldBright} size={28} />
              <AppText variant="heading" color={colors.ivory}>
                LifeQuest
              </AppText>
            </View>
            <View style={[styles.caption, isMobile && styles.mobileCaption]}>
              <AppText variant="display" style={isMobile ? styles.mobileTitle : styles.coverTitle}>
                {t('auth.journeyTitle')}
              </AppText>
            </View>
          </ImageBackground>
          <View style={[styles.right, isMobile && styles.mobileRight]}>
            <View style={styles.formHeader}>
              <AppText variant="title" accessibilityRole="header" style={styles.formTitle}>
                {t(mode === 'signIn' ? 'auth.signIn' : 'auth.signUp')}
              </AppText>
              <LanguagePicker compact />
            </View>
            <AppText variant="body" color={colors.parchmentDim}>
              {t(mode === 'signIn' ? 'auth.signInBody' : 'auth.signUpBody')}
            </AppText>
            <TextField
              autoCapitalize="none"
              keyboardType="email-address"
              label={t('auth.email')}
              onChangeText={setEmail}
              placeholder={t('auth.emailPlaceholder')}
              value={email}
            />
            <TextField
              autoCapitalize="none"
              label={t('auth.password')}
              onChangeText={setPassword}
              placeholder={t('auth.passwordPlaceholder')}
              secureTextEntry
              value={password}
            />
            {error ? (
              <AppText variant="caption" color={colors.danger}>
                {error}
              </AppText>
            ) : null}
            {info ? (
              <AppText variant="caption" color={colors.sage}>
                {info}
              </AppText>
            ) : null}
            <Button
              disabled={busy}
              label={busy ? t('auth.working') : t(mode === 'signIn' ? 'auth.signIn' : 'auth.signUp')}
              onPress={() => {
                void submit();
              }}
            />
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              style={styles.switchMode}
              onPress={() => {
                setMode(mode === 'signIn' ? 'signUp' : 'signIn');
                setError(null);
                setInfo(null);
              }}
            >
              <AppText variant="body" color={colors.goldBright}>
                {t(mode === 'signIn' ? 'auth.needAccount' : 'auth.haveAccount')}
              </AppText>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, justifyContent: 'center', alignItems: 'center' },
  frame: { width: '100%', backgroundColor: colors.backgroundRaised, overflow: 'hidden' },
  wideFrame: {
    maxWidth: 1192,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
  },
  mobileFrame: { flex: 1 },
  art: { justifyContent: 'space-between', alignItems: 'flex-start', overflow: 'hidden' },
  coverImage: { width: '100%', height: '100%' },
  wideArt: { flex: 1.2, minHeight: 598, padding: spacing.xl },
  mobileArt: { height: 188, padding: spacing.lg },
  brand: {
    backgroundColor: '#151911ed',
    paddingVertical: 5,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  caption: {
    backgroundColor: '#131710df',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    maxWidth: '97%',
    borderLeftWidth: 2,
    borderColor: colors.gold,
  },
  mobileCaption: { paddingVertical: 5, paddingHorizontal: spacing.md },
  coverTitle: { fontSize: 39, lineHeight: 49, color: colors.ivory },
  mobileTitle: { fontSize: 25, lineHeight: 34, color: colors.ivory },
  right: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
    justifyContent: 'center',
    backgroundColor: colors.backgroundRaised,
    paddingHorizontal: '4%',
    paddingVertical: spacing.xxl,
    gap: spacing.lg,
  },
  mobileRight: { width: '100%', paddingHorizontal: spacing.xl, paddingVertical: spacing.xl, flex: 0 },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  formTitle: { flexShrink: 1 },
  switchMode: { alignItems: 'center', justifyContent: 'center', minHeight: 44 },
});
