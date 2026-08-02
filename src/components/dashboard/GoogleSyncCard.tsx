import { Pressable, StyleSheet, Text, View, Modal, ScrollView } from "react-native";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  LogIn,
  LogOut,
  RefreshCw,
  RotateCcw,
  Sparkles
} from "lucide-react-native";

import { SectionCard } from "../SectionCard";
import { useTheme } from "../../providers/ThemeProvider";
import { SyncHistoryEntry, SyncRunMode, SyncRunStatus } from "../../types/finance";
import type { GoogleSyncState } from "../../hooks/useGoogleSync";

type Props = Pick<
  GoogleSyncState,
  | "googleAccountEmail"
  | "syncNotice"
  | "syncInProgress"
  | "googleConnected"
  | "lastSyncError"
  | "spreadsheetUrl"
  | "lastSyncAt"
  | "lastSyncStatus"
  | "lastSyncMode"
  | "syncCounts"
  | "recentSyncHistory"
  | "googleAuthSetup"
  | "connectGoogle"
  | "disconnectGoogle"
  | "runSync"
  | "openSpreadsheet"
  | "matchingSheets"
  | "showRestoreModal"
  | "restoreFromSheet"
  | "skipRestoreAndCreateNew"
  | "closeRestoreModal"
>;

// ─── Local helpers ────────────────────────────────────────────────────────────

function formatTimestampLabel(timestamp?: string) {
  if (!timestamp) return "Never";
  try {
    return new Date(timestamp).toLocaleString();
  } catch {
    return timestamp;
  }
}

function formatRelativeTime(timestamp?: string) {
  if (!timestamp) return "Never";
  const then = new Date(timestamp).getTime();
  if (Number.isNaN(then)) return timestamp;

  const diffMs = Date.now() - then;
  if (diffMs < 0) return "Just now";

  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

function formatSyncModeLabel(mode?: SyncRunMode) {
  if (mode === "failed_only") return "Failed only";
  if (mode === "all_unsynced") return "All unsynced";
  return "Not set";
}

function formatSyncStatusLabel(status?: SyncRunStatus) {
  if (!status) return "Not started";
  if (status === "success") return "Success";
  if (status === "partial") return "Partial";
  if (status === "failed") return "Failed";
  return "No changes";
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function SyncStatusTile({
  tone,
  icon,
  label,
  total,
  transactions,
  budgets
}: {
  tone: "positive" | "negative" | "warning";
  icon: React.ReactNode;
  label: string;
  total: number;
  transactions: number;
  budgets: number;
}) {
  const { theme } = useTheme();
  const styles = createStyles(theme);
  return (
    <View
      style={[
        styles.syncStatusTile,
        tone === "positive" && styles.syncStatusTilePositive,
        tone === "negative" && styles.syncStatusTileNegative,
        tone === "warning" && styles.syncStatusTileWarning
      ]}
    >
      <View style={styles.syncStatusTileHeader}>
        {icon}
        <Text style={styles.syncStatusTileLabel}>{label}</Text>
      </View>
      <Text
        style={[
          styles.syncStatusTileTotal,
          tone === "positive" && { color: theme.colors.success },
          tone === "negative" && { color: theme.colors.danger },
          tone === "warning" && { color: theme.colors.warning }
        ]}
      >
        {total}
      </Text>
      <Text style={styles.syncStatusTileMeta}>
        {transactions} tx · {budgets} budgets
      </Text>
    </View>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function GoogleSyncCard({
  googleAccountEmail,
  syncNotice,
  syncInProgress,
  googleConnected,
  lastSyncError,
  spreadsheetUrl,
  lastSyncAt,
  lastSyncStatus,
  lastSyncMode,
  syncCounts,
  recentSyncHistory,
  googleAuthSetup,
  connectGoogle,
  disconnectGoogle,
  runSync,
  openSpreadsheet,
  matchingSheets,
  showRestoreModal,
  restoreFromSheet,
  skipRestoreAndCreateNew,
  closeRestoreModal
}: Props) {
  const { theme } = useTheme();
  const styles = createStyles(theme);

  const {
    syncedTransactions,
    syncedBudgets,
    pendingTransactions,
    pendingBudgets,
    failedTransactions,
    failedBudgets
  } = syncCounts;

  const totalSynced = syncedTransactions + syncedBudgets;
  const totalPending = pendingTransactions + pendingBudgets;
  const totalFailed = failedTransactions + failedBudgets;
  const hasFailures = failedTransactions > 0 || failedBudgets > 0;

  return (
    <SectionCard
      title="Google Sheets sync"
      subtitle="Transactions, budgets, and a live Summary tab mirrored to your spreadsheet"
    >
      {/* Connection hero */}
      <View
        style={[
          styles.syncHero,
          googleConnected ? styles.syncHeroConnected : styles.syncHeroDisconnected
        ]}
      >
        <View style={styles.syncHeroRow}>
          <View
            style={[
              styles.syncHeroDot,
              googleConnected ? styles.syncHeroDotConnected : styles.syncHeroDotDisconnected
            ]}
          />
          <View style={styles.syncHeroTextWrap}>
            <Text style={styles.syncHeroStatus}>
              {googleConnected ? "Connected" : "Not connected"}
            </Text>
            <Text style={styles.syncHeroDetail} numberOfLines={1}>
              {googleConnected
                ? (googleAccountEmail ?? "Signed in")
                : "Connect your Google account to start mirroring data"}
            </Text>
          </View>
          {googleConnected ? (
            <View style={styles.syncHeroMeta}>
              <Text style={styles.syncHeroMetaLabel}>Last sync</Text>
              <Text style={styles.syncHeroMetaValue}>{formatRelativeTime(lastSyncAt)}</Text>
            </View>
          ) : null}
        </View>

        {googleConnected && lastSyncStatus ? (
          <View style={styles.syncHeroFooter}>
            <View
              style={[
                styles.syncHeroBadge,
                lastSyncStatus === "success" && styles.syncHeroBadgeSuccess,
                lastSyncStatus === "partial" && styles.syncHeroBadgeWarning,
                lastSyncStatus === "failed" && styles.syncHeroBadgeDanger,
                lastSyncStatus === "noop" && styles.syncHeroBadgeMuted
              ]}
            >
              <Text style={styles.syncHeroBadgeLabel}>
                {formatSyncStatusLabel(lastSyncStatus as SyncRunStatus)}
              </Text>
            </View>
            <Text style={styles.syncHeroFooterText}>
              {formatSyncModeLabel(lastSyncMode)} · {formatTimestampLabel(lastSyncAt)}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Sync count tiles (shown only when connected) */}
      {googleConnected ? (
        <View style={styles.syncStatusGrid}>
          <SyncStatusTile
            tone="positive"
            icon={<CheckCircle2 color={theme.colors.success} size={18} strokeWidth={2.4} />}
            label="Synced"
            total={totalSynced}
            transactions={syncedTransactions}
            budgets={syncedBudgets}
          />
          <SyncStatusTile
            tone="warning"
            icon={<Clock color={theme.colors.warning} size={18} strokeWidth={2.4} />}
            label="Pending"
            total={totalPending}
            transactions={pendingTransactions}
            budgets={pendingBudgets}
          />
          <SyncStatusTile
            tone="negative"
            icon={<AlertTriangle color={theme.colors.danger} size={18} strokeWidth={2.4} />}
            label="Failed"
            total={totalFailed}
            transactions={failedTransactions}
            budgets={failedBudgets}
          />
        </View>
      ) : null}

      {/* Error and notice banners */}
      {lastSyncError ? (
        <View style={styles.syncAlertDanger}>
          <AlertTriangle color={theme.colors.danger} size={16} strokeWidth={2.4} />
          <Text style={styles.syncAlertDangerText}>{lastSyncError}</Text>
        </View>
      ) : null}
      {syncNotice ? (
        <View style={styles.syncAlertInfo}>
          <Sparkles color={theme.colors.info} size={16} strokeWidth={2.4} />
          <Text style={styles.syncAlertInfoText}>{syncNotice}</Text>
        </View>
      ) : null}

      {/* Action bar */}
      <View style={styles.syncActionBar}>
        {googleConnected ? (
          <Pressable
            onPress={() => void runSync("all_unsynced")}
            disabled={syncInProgress}
            style={[styles.syncPrimaryButton, syncInProgress && styles.googleButtonDisabled]}
          >
            <RefreshCw color={theme.colors.surface} size={18} strokeWidth={2.4} />
            <Text style={styles.syncPrimaryLabel}>
              {syncInProgress ? "Syncing..." : "Sync now"}
            </Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => void connectGoogle()}
            disabled={syncInProgress}
            style={[styles.syncPrimaryButton, syncInProgress && styles.googleButtonDisabled]}
          >
            <LogIn color={theme.colors.surface} size={18} strokeWidth={2.4} />
            <Text style={styles.syncPrimaryLabel}>
              {syncInProgress ? "Connecting..." : "Connect Google"}
            </Text>
          </Pressable>
        )}

        {googleConnected && hasFailures ? (
          <Pressable
            onPress={() => void runSync("failed_only")}
            disabled={syncInProgress}
            style={[styles.syncSecondaryButton, syncInProgress && styles.googleButtonDisabled]}
          >
            <RotateCcw color={theme.colors.warning} size={16} strokeWidth={2.4} />
            <Text style={[styles.syncSecondaryLabel, { color: theme.colors.warning }]}>
              Retry failed
            </Text>
          </Pressable>
        ) : null}

        {spreadsheetUrl ? (
          <Pressable
            onPress={() => void openSpreadsheet()}
            disabled={syncInProgress}
            style={[styles.syncSecondaryButton, syncInProgress && styles.googleButtonDisabled]}
          >
            <ExternalLink color={theme.colors.primary} size={16} strokeWidth={2.4} />
            <Text style={[styles.syncSecondaryLabel, { color: theme.colors.primary }]}>
              Open sheet
            </Text>
          </Pressable>
        ) : null}
      </View>

      {/* Disconnect link */}
      {googleConnected ? (
        <Pressable
          onPress={() => void disconnectGoogle()}
          disabled={syncInProgress}
          style={styles.syncDisconnectLink}
        >
          <LogOut color={theme.colors.textSubtle} size={14} strokeWidth={2.2} />
          <Text style={styles.syncDisconnectLabel}>
            {syncInProgress ? "Disconnecting..." : "Disconnect Google"}
          </Text>
        </Pressable>
      ) : null}

      {/* Setup checklist */}
      {!googleAuthSetup.configured || !googleAuthSetup.supportsNativeGoogleSignIn ? (
        <View style={styles.syncSetupPanel}>
          <Text style={styles.syncSetupTitle}>Setup required</Text>
          <Text style={styles.syncSetupHint}>
            {googleAuthSetup.configured
              ? `${googleAuthSetup.envVarName} is configured, but native Google sign-in isn't available here.`
              : `Missing ${googleAuthSetup.envVarName}. Add it to your .env file, then restart Metro and rebuild the development app.`}
          </Text>
          <View style={styles.checklist}>
            {googleAuthSetup.setupChecklist.map((item) => (
              <Text key={item} style={styles.checklistItem}>
                - {item}
              </Text>
            ))}
          </View>
        </View>
      ) : null}

      {/* Sync history */}
      <View style={styles.historyContainer}>
        <View style={styles.historyHeader}>
          <Text style={styles.historyTitle}>Recent sync runs</Text>
          {recentSyncHistory.length ? (
            <Text style={styles.historyCountLabel}>
              {recentSyncHistory.length} recent
            </Text>
          ) : null}
        </View>
        {recentSyncHistory.length ? (
          recentSyncHistory.map((entry: SyncHistoryEntry) => (
            <View key={entry.id} style={styles.historyRow}>
              <View style={styles.historyRowTop}>
                <View
                  style={[
                    styles.historyStatusDot,
                    entry.status === "success" && styles.historyStatusDotSuccess,
                    entry.status === "partial" && styles.historyStatusDotWarning,
                    entry.status === "failed" && styles.historyStatusDotDanger,
                    entry.status === "noop" && styles.historyStatusDotMuted
                  ]}
                />
                <Text style={styles.historyRowTitle}>
                  {formatSyncStatusLabel(entry.status)}
                </Text>
                <Text style={styles.historyRowTime}>
                  {formatRelativeTime(entry.finishedAt)}
                </Text>
              </View>
              <Text style={styles.historyRowMeta}>
                {formatSyncModeLabel(entry.mode)} · Tx {entry.transactionsExported}/
                {entry.transactionsAttempted} · Budgets {entry.budgetsExported}/
                {entry.budgetsAttempted}
              </Text>
              {/* Deletion reconciliation line — only shown when rows were removed */}
              {((entry.transactionsDeleted ?? 0) > 0 || (entry.budgetsDeleted ?? 0) > 0) ? (
                <View style={styles.historyDeletionRow}>
                  <View style={styles.historyDeletionBadge}>
                    <Text style={styles.historyDeletionBadgeLabel}>Removed</Text>
                  </View>
                  <Text style={styles.historyDeletionText}>
                    {entry.transactionsDeleted ?? 0} tx · {entry.budgetsDeleted ?? 0} budgets cleaned from sheet
                  </Text>
                </View>
              ) : null}
              {entry.message ? (
                <Text style={styles.historyRowError}>{entry.message}</Text>
              ) : null}
            </View>
          ))
        ) : (
          <Text style={styles.historyEmpty}>No sync runs yet.</Text>
        )}
      </View>

      <Text style={styles.helperText}>
        Use the installed Android development build on your phone for Google sign-in and sync.
        Expo Go does not include the native Google module for this flow.
      </Text>

      {/* Restore Backups Modal */}
      <Modal
        visible={showRestoreModal}
        transparent
        animationType="slide"
        onRequestClose={closeRestoreModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Restore Backup?</Text>
              <Text style={styles.modalSubtitle}>
                We found existing backups in your Google Drive. Select one to restore your transactions and budgets, or choose to start fresh.
              </Text>
            </View>

            <ScrollView style={styles.sheetsList} contentContainerStyle={styles.sheetsListContent}>
              {matchingSheets.map((sheet) => {
                const formattedDate = sheet.modifiedTime
                  ? new Date(sheet.modifiedTime).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit"
                    })
                  : "Unknown date";
                return (
                  <Pressable
                    key={sheet.id}
                    onPress={() => void restoreFromSheet(sheet.id)}
                    style={({ pressed }) => [
                      styles.sheetItem,
                      pressed && styles.sheetItemPressed
                    ]}
                  >
                    <View style={styles.sheetItemInfo}>
                      <Text style={styles.sheetItemName} numberOfLines={1}>
                        {sheet.name}
                      </Text>
                      <Text style={styles.sheetItemDate}>
                        Last modified: {formattedDate}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => void skipRestoreAndCreateNew()}
                style={styles.skipRestoreButton}
              >
                <Text style={styles.skipRestoreLabel}>Create brand new spreadsheet</Text>
              </Pressable>

              <Pressable
                onPress={closeRestoreModal}
                style={styles.cancelRestoreButton}
              >
                <Text style={styles.cancelRestoreLabel}>Cancel</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SectionCard>
  );
}

const createStyles = (theme: any) => StyleSheet.create({
  syncHero: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 12
  },
  syncHeroConnected: {
    backgroundColor: theme.colors.successSoft,
    borderColor: theme.colors.success
  },
  syncHeroDisconnected: {
    backgroundColor: theme.colors.surfaceMuted,
    borderColor: theme.colors.border
  },
  syncHeroRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  syncHeroDot: {
    width: 10,
    height: 10,
    borderRadius: 5
  },
  syncHeroDotConnected: {
    backgroundColor: theme.colors.success
  },
  syncHeroDotDisconnected: {
    backgroundColor: theme.colors.textSubtle
  },
  syncHeroTextWrap: {
    flex: 1,
    gap: 2
  },
  syncHeroStatus: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.text,
    fontSize: 15,
    fontWeight: "800"
  },
  syncHeroDetail: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textMuted,
    fontSize: 12
  },
  syncHeroMeta: {
    alignItems: "flex-end",
    gap: 2
  },
  syncHeroMetaLabel: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textSubtle,
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: 0.6
  },
  syncHeroMetaValue: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.text,
    fontSize: 13,
    fontWeight: "700"
  },
  syncHeroFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  syncHeroBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: theme.colors.surfaceMuted
  },
  syncHeroBadgeSuccess: { backgroundColor: theme.colors.success },
  syncHeroBadgeWarning: { backgroundColor: theme.colors.warning },
  syncHeroBadgeDanger: { backgroundColor: theme.colors.danger },
  syncHeroBadgeMuted: { backgroundColor: theme.colors.textSubtle },
  syncHeroBadgeLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.surface,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6
  },
  syncHeroFooterText: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textMuted,
    fontSize: 11,
    flex: 1
  },
  syncStatusGrid: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12
  },
  syncStatusTile: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 6,
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border
  },
  syncStatusTilePositive: {
    backgroundColor: theme.colors.successSoft,
    borderColor: theme.colors.success
  },
  syncStatusTileNegative: {
    backgroundColor: theme.colors.dangerSoft,
    borderColor: theme.colors.danger
  },
  syncStatusTileWarning: {
    backgroundColor: theme.colors.warningSoft,
    borderColor: theme.colors.warning
  },
  syncStatusTileHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6
  },
  syncStatusTileLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.textMuted,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6
  },
  syncStatusTileTotal: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 24,
    fontWeight: "800",
    color: theme.colors.text
  },
  syncStatusTileMeta: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textSubtle,
    fontSize: 11
  },
  syncAlertDanger: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: theme.colors.dangerSoft,
    borderWidth: 1,
    borderColor: theme.colors.danger
  },
  syncAlertDangerText: {
    flex: 1,
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.danger,
    fontSize: 12
  },
  syncAlertInfo: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: theme.colors.infoSoft,
    borderWidth: 1,
    borderColor: theme.colors.info
  },
  syncAlertInfoText: {
    flex: 1,
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.info,
    fontSize: 12
  },
  syncActionBar: {
    marginTop: 14,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 10
  },
  syncPrimaryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: theme.colors.primary
  },
  syncPrimaryLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.surface,
    fontSize: 14,
    fontWeight: "700"
  },
  syncSecondaryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  syncSecondaryLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 13,
    fontWeight: "700"
  },
  syncDisconnectLink: {
    marginTop: 10,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 6
  },
  syncDisconnectLabel: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textSubtle,
    fontSize: 12
  },
  syncSetupPanel: {
    marginTop: 14,
    padding: 14,
    borderRadius: 16,
    backgroundColor: theme.colors.surfaceMuted,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 8
  },
  syncSetupTitle: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.text,
    fontSize: 13,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.6
  },
  syncSetupHint: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textMuted,
    fontSize: 12
  },
  checklist: {
    marginTop: 4,
    gap: 8
  },
  checklistItem: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textMuted,
    fontSize: 13,
    lineHeight: 19
  },
  googleButtonDisabled: {
    opacity: 0.55
  },
  historyContainer: {
    marginTop: 8,
    gap: 10
  },
  historyHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  historyTitle: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.text,
    fontSize: 15,
    fontWeight: "800"
  },
  historyCountLabel: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textSubtle,
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.6
  },
  historyRow: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 4,
    ...theme.shadows.soft
  },
  historyRowTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  historyStatusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.border
  },
  historyStatusDotSuccess: { backgroundColor: theme.colors.success },
  historyStatusDotWarning: { backgroundColor: theme.colors.warning },
  historyStatusDotDanger: { backgroundColor: theme.colors.danger },
  historyStatusDotMuted: { backgroundColor: theme.colors.textSubtle },
  historyRowTitle: {
    fontFamily: "IBMPlexSans_700Bold",
    color: theme.colors.text,
    fontSize: 13,
    fontWeight: "700",
    flex: 1
  },
  historyRowTime: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textSubtle,
    fontSize: 11
  },
  historyRowMeta: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textMuted,
    fontSize: 12
  },
  historyRowError: {
    color: theme.colors.danger,
    fontSize: 12,
    fontWeight: "700"
  },
  historyEmpty: {
    fontFamily: "IBMPlexSans_400Regular",
    color: theme.colors.textMuted,
    fontSize: 13
  },
  historyDeletionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 2
  },
  historyDeletionBadge: {
    backgroundColor: theme.colors.dangerSoft,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: "rgba(216, 75, 91, 0.3)"
  },
  historyDeletionBadgeLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 9,
    color: theme.colors.danger,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    fontWeight: "700"
  },
  historyDeletionText: {
    fontFamily: "IBMPlexSans_400Regular",
    fontSize: 11,
    color: theme.colors.textSubtle,
    flex: 1
  },
  helperText: {
    fontFamily: "IBMPlexSans_400Regular",
    marginTop: 6,
    color: theme.colors.textMuted,
    fontSize: 13,
    lineHeight: 19
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end"
  },
  modalContent: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 36,
    maxHeight: "80%",
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  modalHeader: {
    gap: 8,
    marginBottom: 20
  },
  modalTitle: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 20,
    fontWeight: "800",
    color: theme.colors.text
  },
  modalSubtitle: {
    fontFamily: "IBMPlexSans_400Regular",
    fontSize: 14,
    color: theme.colors.textMuted,
    lineHeight: 20
  },
  sheetsList: {
    marginBottom: 20
  },
  sheetsListContent: {
    gap: 12
  },
  sheetItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface
  },
  sheetItemPressed: {
    backgroundColor: theme.colors.surfaceMuted,
    borderColor: theme.colors.primary
  },
  sheetItemInfo: {
    flex: 1,
    gap: 4
  },
  sheetItemName: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.text
  },
  sheetItemDate: {
    fontFamily: "IBMPlexSans_400Regular",
    fontSize: 12,
    color: theme.colors.textSubtle
  },
  modalActions: {
    gap: 12
  },
  skipRestoreButton: {
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: theme.colors.primary,
    alignItems: "center"
  },
  skipRestoreLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.surface
  },
  cancelRestoreButton: {
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "transparent",
    alignItems: "center",
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  cancelRestoreLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 13,
    fontWeight: "700",
    color: theme.colors.textMuted
  }
});
