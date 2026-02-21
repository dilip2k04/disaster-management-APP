import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import api from "../api/api";

export default function AdminDashboard({ navigation }) {
  const [usersCount, setUsersCount] = useState(0);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ────────────────────────────────────────────────
  // Date formatting (same as AlertsScreen)
  // ────────────────────────────────────────────────
  const formatDate = (d) => {
    if (!d) return "Unknown time";

    const date = new Date(d);
    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // ────────────────────────────────────────────────
  // Icon + color mapping by alert type (same as AlertsScreen)
  // ────────────────────────────────────────────────
  const getAlertMeta = (type = "") => {
    const t = type.toLowerCase();

    if (t.includes("flood")) return { icon: "water-outline", color: "#0ea5e9" };
    if (t.includes("fire")) return { icon: "flame-outline", color: "#ef4444" };
    if (t.includes("earthquake")) return { icon: "pulse-outline", color: "#8b5cf6" };
    if (t.includes("storm")) return { icon: "thunderstorm-outline", color: "#f59e0b" };

    return { icon: "warning-outline", color: "#ef4444" };
  };

  // ────────────────────────────────────────────────
  // Fetch data
  // ────────────────────────────────────────────────
  const fetchData = async () => {
    setLoading(true);
    setError(null);

    try {
      const alertsRes = await api.get("/api/disasters");
      const alertsData = alertsRes.data || [];

      // Keep original order → oldest first, newest last
      setAlerts(alertsData);

      setUsersCount(0); // placeholder – replace with real count later
    } catch (err) {
      console.error("Dashboard fetch error:", err);
      setError("Failed to load data. Pull down to retry.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // ────────────────────────────────────────────────
  // Stats calculation
  // ────────────────────────────────────────────────
  const today = new Date().toDateString();

  const todayAlerts = alerts.filter((a) => {
    const alertDate = a.datetime || a.created_at || a.date_time;
    return alertDate && new Date(alertDate).toDateString() === today;
  }).length;

  const stats = [
    { title: "Users", value: usersCount, icon: "people-outline", color: "#3b82f6" },
    { title: "Alerts", value: alerts.length, icon: "warning-outline", color: "#ef4444" },
    { title: "Today", value: todayAlerts, icon: "flash-outline", color: "#f59e0b" },
  ];

  const actions = [
    { title: "Send Alert", icon: "send-outline", color: "#ef4444", screen: "SendAlert" },
    { title: "Users", icon: "people-outline", color: "#3b82f6", screen: "Users" },
    { title: "History", icon: "time-outline", color: "#10b981", screen: "AlertsHistory" },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={fetchData}
            colors={["#3b82f6"]}
          />
        }
        showsVerticalScrollIndicator={false}
        bounces={false}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Admin Dashboard</Text>
          <Text style={styles.subtitle}>Monitor system & manage alerts</Text>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          {stats.map((s, i) => (
            <View key={i} style={[styles.statCard, { borderTopColor: s.color }]}>
              <Ionicons name={s.icon} size={24} color={s.color} />
              <Text style={styles.statValue}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.title}</Text>
            </View>
          ))}
        </View>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          {actions.map((a, i) => (
            <TouchableOpacity
              key={i}
              style={styles.actionCard}
              onPress={() => navigation.navigate(a.screen)}
            >
              <Ionicons name={a.icon} size={28} color={a.color} />
              <Text style={styles.actionText}>{a.title}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Recent Alerts – newest at the bottom */}
        <Text style={styles.sectionTitle}>Recent Alerts (Latest 5)</Text>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#3b82f6" />
            <Text style={styles.loadingText}>Loading recent alerts...</Text>
          </View>
        ) : error ? (
          <View style={styles.center}>
            <Ionicons name="alert-circle-outline" size={48} color="#ef4444" />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={fetchData}>
              <Text style={styles.retryText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        ) : alerts.length === 0 ? (
          <View style={styles.center}>
            <Ionicons name="notifications-off-outline" size={48} color="#94a3b8" />
            <Text style={styles.emptyText}>No alerts yet</Text>
          </View>
        ) : (
          // Show last 5 items → most recent at the bottom
          alerts.slice(-5).map((item) => {
            const meta = getAlertMeta(item.disaster_type);

            return (
              <View
                key={item.id}
                style={[styles.alertCard, { borderLeftColor: meta.color }]}
              >
                <View style={styles.alertHeader}>
                  <Ionicons
                    name={meta.icon}
                    size={26}
                    color={meta.color}
                    style={{ marginRight: 12 }}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.alertType}>{item.disaster_type || "Alert"}</Text>
                    <View style={styles.locationRow}>
                      <Ionicons name="location-outline" size={14} color="#777" />
                      <Text style={styles.alertLocation}>
                        {item.location || "General Area"}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.alertTime}>
                    {formatDate(item.datetime || item.created_at)}
                  </Text>
                </View>

                <Text style={styles.alertMessage}>
                  {item.message || "No details provided"}
                </Text>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
    minHeight: 200,
  },
  header: {
    padding: 20,
    paddingBottom: 12,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: "700",
    color: "#111827",
  },
  subtitle: {
    fontSize: 15,
    color: "#6b7280",
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    marginTop: 24,
    marginBottom: 12,
    paddingHorizontal: 20,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  statCard: {
    width: "32%",
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    borderTopWidth: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  statValue: {
    fontSize: 24,
    fontWeight: "700",
    marginTop: 8,
    color: "#111827",
  },
  statLabel: {
    fontSize: 13,
    color: "#6b7280",
    marginTop: 4,
  },
  actionsGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  actionCard: {
    width: "32%",
    backgroundColor: "#ffffff",
    paddingVertical: 20,
    borderRadius: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  actionText: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
  },

  // Recent Alerts styles (consistent with AlertsScreen)
  alertCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    borderLeftWidth: 5,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  alertHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  alertType: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#111827",
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  alertLocation: {
    fontSize: 13,
    color: "#666",
    marginLeft: 6,
  },
  alertTime: {
    fontSize: 12,
    color: "#999",
  },
  alertMessage: {
    marginTop: 12,
    fontSize: 14,
    color: "#333",
    lineHeight: 20,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: "#6b7280",
  },
  errorText: {
    marginTop: 16,
    fontSize: 16,
    color: "#dc2626",
    textAlign: "center",
  },
  retryBtn: {
    marginTop: 20,
    backgroundColor: "#3b82f6",
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 12,
  },
  retryText: {
    color: "white",
    fontWeight: "600",
  },
  emptyText: {
    marginTop: 12,
    fontSize: 16,
    color: "#94a3b8",
  },
});