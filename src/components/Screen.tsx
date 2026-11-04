import type { ReactNode } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, space } from '../theme';

const COLUMN_STYLE_ID = 'catstream-column-style';

function installWebColumnStyle(): void {
  if (Platform.OS !== 'web') return;
  const doc = (globalThis as { document?: { getElementById: (id: string) => unknown; createElement: (tag: string) => { id: string; textContent: string }; head?: { appendChild: (node: unknown) => void } } }).document;
  if (!doc || doc.getElementById(COLUMN_STYLE_ID) || !doc.head) return;
  const style = doc.createElement('style');
  style.id = COLUMN_STYLE_ID;
  style.textContent = `
    [data-catstream-column="true"] {
      width: min(100%, 960px) !important;
      max-width: 960px !important;
      margin-left: auto !important;
      margin-right: auto !important;
      align-self: center !important;
      box-sizing: border-box;
    }
  `;
  doc.head.appendChild(style);
}

installWebColumnStyle();

export function Screen({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View
        style={styles.column}
        {...(Platform.OS === 'web' ? { dataSet: { catstreamColumn: 'true' } } : {})}
      >
        <View style={styles.header}>
          <Text style={styles.eyebrow}>Catstream</Text>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>
        <View style={styles.body}>{children}</View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    width: '100%',
    backgroundColor: colors.bg,
  },
  column: {
    flex: 1,
    width: '100%',
    maxWidth: 960,
    marginHorizontal: 'auto',
  },
  header: {
    paddingHorizontal: space.screen,
    paddingTop: 8,
    paddingBottom: 12,
    width: '100%',
  },
  eyebrow: {
    color: colors.food,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '700',
    marginTop: 2,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 15,
    marginTop: 2,
  },
  body: {
    flex: 1,
    width: '100%',
  },
});
