import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import * as Clipboard from 'expo-clipboard';

import { QR_PRESETS, theme } from './src/theme';
import {
  addHistoryItem,
  clearHistory,
  HistoryItem,
  loadHistory,
  removeHistoryItem,
} from './src/storage';
import { saveBase64ToGallery, shareBase64Png } from './src/saveShare';
import HistoryModal from './src/components/HistoryModal';

type QRRef = {
  toDataURL: (cb: (data: string) => void) => void;
} | null;

const SIZE_OPTIONS = [180, 240, 300] as const;
type Size = (typeof SIZE_OPTIONS)[number];

export default function App() {
  const [input, setInput] = useState('');
  const [rendered, setRendered] = useState('');
  const [fg, setFg] = useState(QR_PRESETS[0].fg);
  const [bg, setBg] = useState(QR_PRESETS[0].bg);
  const [size, setSize] = useState<Size>(240);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [busy, setBusy] = useState<null | 'save' | 'share'>(null);

  const qrRef = useRef<QRRef>(null);

  useEffect(() => {
    loadHistory().then(setHistory);
  }, []);

  const canGenerate = input.trim().length > 0;

  const handleGenerate = useCallback(async () => {
    const value = input.trim();
    if (!value) return;
    setRendered(value);
    const updated = await addHistoryItem({ value, fg, bg });
    setHistory(updated);
  }, [input, fg, bg]);

  const handlePaste = useCallback(async () => {
    try {
      const text = await Clipboard.getStringAsync();
      if (text) setInput(text);
    } catch {
      // noop
    }
  }, []);

  const handleClearInput = useCallback(() => {
    setInput('');
    setRendered('');
  }, []);

  const getQrBase64 = useCallback(() => {
    return new Promise<string | null>((resolve) => {
      if (!qrRef.current) return resolve(null);
      try {
        qrRef.current.toDataURL((data) => resolve(data));
      } catch {
        resolve(null);
      }
    });
  }, []);

  const handleSave = useCallback(async () => {
    if (!rendered) return;
    setBusy('save');
    try {
      const base64 = await getQrBase64();
      if (!base64) {
        Alert.alert('Could not export', 'Try regenerating the QR code.');
        return;
      }
      const result = await saveBase64ToGallery(base64);
      if (result.ok) {
        Alert.alert('Saved', 'QR code saved to your photo library.');
      } else if (result.reason === 'permission') {
        Alert.alert(
          'Permission needed',
          'Enable photo library access to save QR codes.',
        );
      } else {
        Alert.alert('Save failed', result.message ?? 'Unknown error.');
      }
    } finally {
      setBusy(null);
    }
  }, [rendered, getQrBase64]);

  const handleShare = useCallback(async () => {
    if (!rendered) return;
    setBusy('share');
    try {
      const base64 = await getQrBase64();
      if (!base64) {
        Alert.alert('Could not export', 'Try regenerating the QR code.');
        return;
      }
      const result = await shareBase64Png(base64);
      if (!result.ok && result.reason === 'error') {
        Alert.alert('Share failed', result.message ?? 'Unknown error.');
      }
    } finally {
      setBusy(null);
    }
  }, [rendered, getQrBase64]);

  const handlePickHistory = useCallback((item: HistoryItem) => {
    setInput(item.value);
    setRendered(item.value);
    setFg(item.fg);
    setBg(item.bg);
    setHistoryOpen(false);
  }, []);

  const handleRemoveHistory = useCallback(async (id: string) => {
    const updated = await removeHistoryItem(id);
    setHistory(updated);
  }, []);

  const handleClearHistory = useCallback(() => {
    Alert.alert('Clear history?', 'This will remove all saved entries.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          await clearHistory();
          setHistory([]);
        },
      },
    ]);
  }, []);

  const presetActive = useCallback(
    (presetFg: string, presetBg: string) => fg === presetFg && bg === presetBg,
    [fg, bg],
  );

  const valuePreview = useMemo(() => {
    if (!rendered) return 'Enter a link or text above to generate a QR code.';
    if (rendered.length <= 80) return rendered;
    return `${rendered.slice(0, 77)}…`;
  }, [rendered]);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={theme.colors.bg} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.brand}>QR Forge</Text>
              <Text style={styles.tagline}>Offline QR generator</Text>
            </View>
            <Pressable
              onPress={() => setHistoryOpen(true)}
              style={({ pressed }) => [
                styles.iconButton,
                pressed && styles.pressed,
              ]}
              accessibilityLabel="Open history"
            >
              <Text style={styles.iconButtonText}>History</Text>
              {history.length > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{history.length}</Text>
                </View>
              )}
            </Pressable>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Link or text</Text>
            <View style={styles.inputWrap}>
              <TextInput
                value={input}
                onChangeText={setInput}
                placeholder="https://example.com"
                placeholderTextColor={theme.colors.textMuted}
                style={styles.input}
                autoCapitalize="none"
                autoCorrect={false}
                multiline
                returnKeyType="done"
                blurOnSubmit
                onSubmitEditing={handleGenerate}
              />
              <View style={styles.inputActions}>
                <Pressable
                  onPress={handlePaste}
                  style={({ pressed }) => [
                    styles.chip,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.chipText}>Paste</Text>
                </Pressable>
                {input.length > 0 && (
                  <Pressable
                    onPress={handleClearInput}
                    style={({ pressed }) => [
                      styles.chip,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.chipText}>Clear</Text>
                  </Pressable>
                )}
              </View>
            </View>

            <Pressable
              onPress={handleGenerate}
              disabled={!canGenerate}
              style={({ pressed }) => [
                styles.primaryButton,
                !canGenerate && styles.primaryButtonDisabled,
                pressed && canGenerate && styles.pressed,
              ]}
            >
              <Text style={styles.primaryButtonText}>Generate QR</Text>
            </Pressable>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Style</Text>
            <Text style={styles.sectionHint}>Tap a preset to recolor your code.</Text>
            <View style={styles.presetsRow}>
              {QR_PRESETS.map((preset) => {
                const active = presetActive(preset.fg, preset.bg);
                return (
                  <Pressable
                    key={preset.label}
                    onPress={() => {
                      setFg(preset.fg);
                      setBg(preset.bg);
                    }}
                    style={({ pressed }) => [
                      styles.presetSwatch,
                      { backgroundColor: preset.bg, borderColor: preset.fg },
                      active && styles.presetSwatchActive,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View
                      style={[
                        styles.presetDot,
                        { backgroundColor: preset.fg },
                      ]}
                    />
                    <Text
                      style={[
                        styles.presetLabel,
                        { color: preset.fg },
                      ]}
                      numberOfLines={1}
                    >
                      {preset.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.sectionTitle, { marginTop: theme.spacing.lg }]}>
              Size
            </Text>
            <View style={styles.sizeRow}>
              {SIZE_OPTIONS.map((s) => {
                const active = s === size;
                return (
                  <Pressable
                    key={s}
                    onPress={() => setSize(s)}
                    style={({ pressed }) => [
                      styles.sizeChip,
                      active && styles.sizeChipActive,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.sizeChipText,
                        active && styles.sizeChipTextActive,
                      ]}
                    >
                      {s}px
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={[styles.card, styles.qrCard]}>
            <View
              style={[
                styles.qrFrame,
                {
                  backgroundColor: bg,
                  width: size + 32,
                  height: size + 32,
                },
              ]}
            >
              {rendered ? (
                <QRCode
                  value={rendered}
                  size={size}
                  color={fg}
                  backgroundColor={bg}
                  ecl="H"
                  getRef={(c) => {
                    qrRef.current = c as unknown as QRRef;
                  }}
                />
              ) : (
                <View style={[styles.qrPlaceholder, { width: size, height: size }]}>
                  <Text style={styles.qrPlaceholderText}>
                    Your QR code{'\n'}will appear here
                  </Text>
                </View>
              )}
            </View>
            <Text style={styles.qrValue} numberOfLines={2}>
              {valuePreview}
            </Text>

            <View style={styles.actionsRow}>
              <Pressable
                onPress={handleSave}
                disabled={!rendered || busy !== null}
                style={({ pressed }) => [
                  styles.secondaryButton,
                  (!rendered || busy !== null) && styles.secondaryButtonDisabled,
                  pressed && rendered && styles.pressed,
                ]}
              >
                {busy === 'save' ? (
                  <ActivityIndicator color={theme.colors.text} />
                ) : (
                  <Text style={styles.secondaryButtonText}>Save</Text>
                )}
              </Pressable>
              <Pressable
                onPress={handleShare}
                disabled={!rendered || busy !== null}
                style={({ pressed }) => [
                  styles.secondaryButton,
                  styles.shareButton,
                  (!rendered || busy !== null) && styles.secondaryButtonDisabled,
                  pressed && rendered && styles.pressed,
                ]}
              >
                {busy === 'share' ? (
                  <ActivityIndicator color={theme.colors.white} />
                ) : (
                  <Text style={[styles.secondaryButtonText, { color: theme.colors.white }]}>
                    Share
                  </Text>
                )}
              </Pressable>
            </View>
          </View>

          <Text style={styles.footer}>
            100% offline · No data leaves your device
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>

      <HistoryModal
        visible={historyOpen}
        items={history}
        onClose={() => setHistoryOpen(false)}
        onPick={handlePickHistory}
        onRemove={handleRemoveHistory}
        onClearAll={handleClearHistory}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  scroll: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xl * 2,
    gap: theme.spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    color: theme.colors.text,
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  tagline: {
    color: theme.colors.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
  iconButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 6,
  },
  iconButtonText: {
    color: theme.colors.text,
    fontWeight: '600',
    fontSize: 13,
  },
  badge: {
    minWidth: 20,
    paddingHorizontal: 6,
    height: 20,
    borderRadius: 10,
    backgroundColor: theme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: theme.colors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  card: {
    backgroundColor: theme.colors.bgElevated,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: theme.spacing.md,
  },
  label: {
    color: theme.colors.textMuted,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontWeight: '600',
  },
  inputWrap: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 8,
  },
  input: {
    color: theme.colors.text,
    fontSize: 16,
    minHeight: 48,
    maxHeight: 120,
    textAlignVertical: 'top',
  },
  inputActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 4,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: theme.colors.bgElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  chipText: {
    color: theme.colors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  primaryButton: {
    backgroundColor: theme.colors.accent,
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: theme.colors.accent,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 4,
  },
  primaryButtonDisabled: {
    backgroundColor: theme.colors.accentSoft,
    opacity: 0.5,
    shadowOpacity: 0,
  },
  primaryButtonText: {
    color: theme.colors.white,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  sectionTitle: {
    color: theme.colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  sectionHint: {
    color: theme.colors.textMuted,
    fontSize: 12,
    marginTop: -theme.spacing.sm,
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  presetSwatch: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: theme.radius.md,
    borderWidth: 2,
    gap: 8,
    minWidth: 96,
  },
  presetSwatchActive: {
    transform: [{ scale: 1.04 }],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 3,
  },
  presetDot: {
    width: 14,
    height: 14,
    borderRadius: 4,
  },
  presetLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  sizeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  sizeChip: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  sizeChipActive: {
    backgroundColor: theme.colors.accent,
    borderColor: theme.colors.accent,
  },
  sizeChipText: {
    color: theme.colors.text,
    fontWeight: '600',
  },
  sizeChipTextActive: {
    color: theme.colors.white,
  },
  qrCard: {
    alignItems: 'center',
  },
  qrFrame: {
    borderRadius: theme.radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.45,
    shadowRadius: 24,
    elevation: 8,
  },
  qrPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: theme.radius.md,
    borderColor: theme.colors.border,
  },
  qrPlaceholderText: {
    color: theme.colors.textMuted,
    textAlign: 'center',
    fontSize: 13,
  },
  qrValue: {
    color: theme.colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: theme.spacing.md,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  secondaryButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  shareButton: {
    backgroundColor: theme.colors.accent,
    borderColor: theme.colors.accent,
  },
  secondaryButtonDisabled: {
    opacity: 0.5,
  },
  secondaryButtonText: {
    color: theme.colors.text,
    fontWeight: '700',
    fontSize: 15,
  },
  footer: {
    color: theme.colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
});
