import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Pressable,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeMode } from '../src/state/ThemeContext';
import {
  verifyCode,
  sendVerificationEmail,
  generateVerificationCode,
  deleteVerificationCode,
} from '../src/services/emailVerification';

export default function VerificationCodeScreen({ navigation, route }) {
  const { email, onVerificationSuccess } = route.params || {};
  const insets = useSafeAreaInsets();
  const { mode } = useThemeMode();
  const isDark = mode === 'dark';

  const [code, setCode] = useState(['', '', '', '']);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState('');

  const inputRefs = [useRef(null), useRef(null), useRef(null), useRef(null)];

  const palette = {
    background: isDark ? '#0F1115' : '#FFFFFF',
    surface: isDark ? '#111827' : '#FFFFFF',
    text: isDark ? '#E5E7EB' : '#111827',
    muted: isDark ? '#9CA3AF' : '#6B7280',
    border: isDark ? '#374151' : '#E5E7EB',
    inputBg: isDark ? '#1F2937' : '#F9FAFB',
    error: '#DC2626',
  };

  useEffect(() => {
    // Focus first input on mount
    setTimeout(() => inputRefs[0].current?.focus(), 100);
  }, []);

  const handleCodeChange = (index, value) => {
    // Only allow numbers
    if (value && !/^\d$/.test(value)) return;

    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);
    setError('');

    // Auto-focus next input
    if (value && index < 3) {
      inputRefs[index + 1].current?.focus();
    }

    // Auto-verify when all 4 digits are entered
    if (value && index === 3 && newCode.every((digit) => digit !== '')) {
      handleVerify(newCode.join(''));
    }
  };

  const handleKeyPress = (index, key) => {
    if (key === 'Backspace' && !code[index] && index > 0) {
      inputRefs[index - 1].current?.focus();
    }
  };

  const handleVerify = async (codeString = null) => {
    const verificationCode = codeString || code.join('');

    if (verificationCode.length !== 4) {
      setError('Please enter all 4 digits');
      return;
    }

    setIsVerifying(true);
    setError('');

    try {
      const result = await verifyCode(email, verificationCode);

      if (result.valid) {
        // Delete the code from Firestore
        await deleteVerificationCode(email);

        // Show success message
        Alert.alert('Verified', 'Your email has been verified successfully!');

        // Call success callback if provided
        if (onVerificationSuccess) {
          onVerificationSuccess();
        }

        // Navigate back or to the appropriate screen
        navigation.goBack();
      } else {
        setError(result.error || 'Invalid verification code');
        setCode(['', '', '', '']);
        inputRefs[0].current?.focus();
      }
    } catch (error) {
      setError('Failed to verify code. Please try again.');
      console.log('[VerificationCode] Error:', error?.message || error);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendCode = async () => {
    setIsResending(true);
    setError('');

    try {
      const newCode = generateVerificationCode();
      const sent = await sendVerificationEmail(email, newCode);

      if (sent) {
        Alert.alert(
          'Code Sent',
          `A new verification code has been sent to ${email}`,
          [{ text: 'OK' }]
        );
        setCode(['', '', '', '']);
        inputRefs[0].current?.focus();
      } else {
        setError('Failed to send verification code. Please try again.');
      }
    } catch (error) {
      setError('Failed to resend code. Please try again.');
      console.log('[VerificationCode] Resend error:', error?.message || error);
    } finally {
      setIsResending(false);
    }
  };

  const headerTop = insets.top + 8;
  const headerHeight = insets.top + 64;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: headerTop,
            height: headerHeight,
            backgroundColor: palette.surface,
            borderBottomColor: palette.border,
          },
        ]}
      >
        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={10}
          style={({ pressed }) => [
            styles.backButton(isDark),
            { top: headerTop, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Feather name="chevron-left" size={22} color={palette.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: palette.text }]}>Verify Email</Text>
        <View style={[styles.headerSpacer, { top: headerTop }]} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <View style={[styles.content, { backgroundColor: palette.background }]}>
          <View style={styles.iconContainer}>
            <View style={[styles.iconCircle, { backgroundColor: palette.inputBg }]}>
              <Feather name="mail" size={32} color="#22C55E" />
            </View>
          </View>

          <Text style={[styles.title, { color: palette.text }]}>Enter Verification Code</Text>
          <Text style={[styles.subtitle, { color: palette.muted }]}>
            We've sent a 4-digit code to
          </Text>
          <Text style={[styles.email, { color: palette.text }]}>{email}</Text>

          <View style={styles.codeContainer}>
            {code.map((digit, index) => (
              <TextInput
                key={index}
                ref={inputRefs[index]}
                style={[
                  styles.codeInput,
                  {
                    backgroundColor: palette.inputBg,
                    borderColor: error ? palette.error : palette.border,
                    color: palette.text,
                  },
                ]}
                value={digit}
                onChangeText={(value) => handleCodeChange(index, value)}
                onKeyPress={({ nativeEvent: { key } }) => handleKeyPress(index, key)}
                keyboardType="number-pad"
                maxLength={1}
                selectTextOnFocus
                editable={!isVerifying}
                accessibilityLabel={`Digit ${index + 1}`}
              />
            ))}
          </View>

          {error ? <Text style={[styles.errorText, { color: palette.error }]}>{error}</Text> : null}

          <Pressable
            style={[
              styles.verifyButton,
              isVerifying && styles.verifyButtonDisabled,
            ]}
            onPress={() => handleVerify()}
            disabled={isVerifying || code.some((digit) => digit === '')}
          >
            {isVerifying ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.verifyButtonText}>Verify Code</Text>
            )}
          </Pressable>

          <View style={styles.resendContainer}>
            <Text style={[styles.resendText, { color: palette.muted }]}>Didn't receive the code?</Text>
            <Pressable
              onPress={handleResendCode}
              disabled={isResending}
              style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
            >
              {isResending ? (
                <ActivityIndicator size="small" color="#22C55E" style={{ marginLeft: 8 }} />
              ) : (
                <Text style={[styles.resendLink, { color: '#22C55E' }]}>Resend Code</Text>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  header: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backButton: (isDark) => ({
    position: 'absolute',
    left: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: isDark ? '#1F2937' : '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  }),
  headerTitle: { fontSize: 17, fontWeight: '600' },
  headerSpacer: { position: 'absolute', right: 12, width: 40, height: 40 },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: 24,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    marginBottom: 4,
    textAlign: 'center',
  },
  email: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 32,
    textAlign: 'center',
  },
  codeContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 16,
  },
  codeInput: {
    width: 60,
    height: 60,
    borderRadius: 12,
    borderWidth: 2,
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  errorText: {
    fontSize: 14,
    marginBottom: 16,
    textAlign: 'center',
  },
  verifyButton: {
    backgroundColor: '#22C55E',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
    minWidth: 200,
    alignItems: 'center',
    marginTop: 8,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  verifyButtonDisabled: {
    opacity: 0.6,
  },
  verifyButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  resendContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
    gap: 6,
  },
  resendText: {
    fontSize: 14,
  },
  resendLink: {
    fontSize: 14,
    fontWeight: '600',
  },
});
