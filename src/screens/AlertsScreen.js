import React, { useEffect, useState } from "react";
import {
  FlatList,
  View,
  Text,
  StyleSheet,
  RefreshControl,
  SafeAreaView,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import api from "../api/api";

/* =================================================
   HELPERS
================================================= */

const formatDate = (d) => {
  if (!d) return "";

  try {
    const date = new Date(d);
    
    // Check if date is valid
    if (isNaN(date.getTime())) return "";
    
    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch (e) {
    console.log("Date parsing error:", e);
    return "";
  }
};

/* ================= ICON + COLOR MAP ================= */

const getAlertMeta = (type = "") => {
  const t = type.toLowerCase();

  if (t.includes("flood") || t.includes("flooding"))
    return { icon: "water-outline", color: "#0ea5e9", bgColor: "#e0f2fe" };

  if (t.includes("fire") || t.includes("wildfire"))
    return { icon: "flame-outline", color: "#ef4444", bgColor: "#fee2e2" };

  if (t.includes("earthquake") || t.includes("quake"))
    return { icon: "pulse-outline", color: "#8b5cf6", bgColor: "#ede9fe" };

  if (t.includes("storm") || t.includes("hurricane") || t.includes("tornado"))
    return { icon: "thunderstorm-outline", color: "#f59e0b", bgColor: "#fef3c7" };

  if (t.includes("cyclone"))
    return { icon: "hurricane-outline", color: "#0891b2", bgColor: "#cffafe" };

  if (t.includes("landslide") || t.includes("mudslide"))
    return { icon: "earth-outline", color: "#92400e", bgColor: "#fef3c7" };

  if (t.includes("tsunami"))
    return { icon: "water-outline", color: "#1e40af", bgColor: "#dbeafe" };

  if (t.includes("heatwave") || t.includes("heat wave"))
    return { icon: "thermometer-outline", color: "#dc2626", bgColor: "#fee2e2" };

  return { icon: "warning-outline", color: "#64748b", bgColor: "#f1f5f9" };
};

/* =================================================
   COMPONENT
================================================= */

export default function AlertsScreen() {
  const [alerts, setAlerts] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  /* ================= FETCH ================= */

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/disasters");
      setAlerts((res.data || []).reverse());
    } catch (e) {
      console.log("Error fetching alerts:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, []);

  /* ================= REFRESH ================= */

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAlerts();
    setRefreshing(false);
  };

  /* ================= RENDER EMPTY STATE ================= */

  const renderEmptyState = () => (
    <View style={styles.empty}>
      <Ionicons
        name="notifications-off-outline"
        size={80}
        color="#cbd5e1"
      />
      <Text style={styles.emptyTitle}>No Active Alerts</Text>
      <Text style={styles.emptySubtitle}>
        Pull down to refresh or check back later
      </Text>
    </View>
  );

  /* ================= RENDER LOADING STATE ================= */

  const renderLoadingState = () => (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#ef4444" />
      <Text style={styles.loadingText}>Loading alerts...</Text>
    </View>
  );

  /* =================================================
     UI
  ================================================= */

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* ================= HEADER BAR ================= */}
      
      <View style={styles.headerBar}>
        <View style={styles.headerIconContainer}>
          <Ionicons name="notifications-outline" size={22} color="#ef4444" />
        </View>
        <Text style={styles.headerTitle}>Active Alerts</Text>
        {alerts.length > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{alerts.length}</Text>
          </View>
        )}
      </View>

      {/* ================= MAIN CONTENT ================= */}
      
      {loading && !refreshing ? (
        renderLoadingState()
      ) : !alerts.length ? (
        renderEmptyState()
      ) : (
        /* ================= LIST ================= */
        <FlatList
          data={alerts}
          keyExtractor={(i) => i.id?.toString() || Math.random().toString()}
          refreshControl={
            <RefreshControl 
              refreshing={refreshing} 
              onRefresh={onRefresh}
              colors={["#ef4444"]}
              tintColor="#ef4444"
            />
          }
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          renderItem={({ item, index }) => {
            const meta = getAlertMeta(item.disaster_type);
            
            return (
              <View
                style={[
                  styles.card,
                  { 
                    borderLeftColor: meta.color,
                    backgroundColor: meta.bgColor || '#fff' 
                  },
                ]}
              >
                {/* Header */}
                <View style={styles.cardHeader}>
                  <View style={[styles.iconContainer, { backgroundColor: meta.color + '20' }]}>
                    <Ionicons
                      name={meta.icon}
                      size={24}
                      color={meta.color}
                    />
                  </View>

                  <View style={styles.cardHeaderContent}>
                    <Text style={styles.disasterType}>
                      {item.disaster_type || 'General Alert'}
                    </Text>

                    <View style={styles.locationRow}>
                      <Ionicons
                        name="location-outline"
                        size={14}
                        color="#64748b"
                      />
                      <Text style={styles.locationText}>
                        {item.location || 'General Area'}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.timeText}>
                    {formatDate(item.datetime || item.created_at)}
                  </Text>
                </View>

                {/* Message */}
                {item.message && (
                  <View style={styles.messageContainer}>
                    <Text style={styles.messageText}>{item.message}</Text>
                  </View>
                )}

                {/* Timestamp footer for older items */}
                {index === alerts.length - 1 && (
                  <View style={styles.footer}>
                    <Text style={styles.footerText}>
                      Latest updates shown first
                    </Text>
                  </View>
                )}
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

/* =================================================
   PROFESSIONAL STYLES
================================================= */

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },

  /* HEADER BAR */
  headerBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: "#fff",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },

  headerIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#fee2e2",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  headerTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#1e293b",
    flex: 1,
  },

  badge: {
    backgroundColor: "#ef4444",
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    minWidth: 24,
    alignItems: "center",
  },

  badgeText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
  },

  /* LIST */
  listContainer: {
    padding: 16,
    paddingBottom: 30,
  },

  /* CARD */
  card: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 5,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },

  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
  },

  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
  },

  cardHeaderContent: {
    flex: 1,
    marginLeft: 12,
  },

  disasterType: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1e293b",
    marginBottom: 4,
    textTransform: "capitalize",
  },

  locationRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  locationText: {
    fontSize: 13,
    color: "#64748b",
    marginLeft: 4,
    fontWeight: "500",
  },

  timeText: {
    fontSize: 12,
    color: "#94a3b8",
    fontWeight: "500",
  },

  messageContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
  },

  messageText: {
    fontSize: 14,
    color: "#334155",
    lineHeight: 22,
  },

  footer: {
    marginTop: 12,
    alignItems: "center",
  },

  footerText: {
    fontSize: 11,
    color: "#94a3b8",
    fontStyle: "italic",
  },

  /* EMPTY STATE */
  empty: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
    paddingBottom: 60,
  },

  emptyTitle: {
    marginTop: 16,
    fontSize: 20,
    fontWeight: "700",
    color: "#1e293b",
  },

  emptySubtitle: {
    marginTop: 8,
    fontSize: 14,
    color: "#94a3b8",
    textAlign: "center",
  },

  /* LOADING STATE */
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingBottom: 60,
  },

  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: "#64748b",
  },
});