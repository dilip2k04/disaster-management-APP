// src/screens/UsersScreen.js   (or wherever this component lives)

import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import api from "../api/api";   // your axios instance

export default function UsersScreen() {
  const [users, setUsers] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadUsers = useCallback(async () => {
    setError(null);
    setLoading(true);

    try {
      const res = await api.get("/api/admin/users");
      setUsers(res.data || []);
    } catch (err) {
      console.error("Users fetch failed:", err);

      let message = "Failed to load registered users.";

      if (err.response) {
        if (err.response.status === 401) {
          message = "Admin session expired or not logged in.\nPlease login as admin first.";
        } else if (err.response.status === 404) {
          message = "API route /api/admin/users not found (404).\nMake sure Flask server is restarted and route exists.";
        } else if (err.response.status >= 500) {
          message = "Server error occurred. Please check Flask logs.";
        } else {
          message = `Unexpected server response (${err.response.status})`;
        }
      } else if (err.request) {
        message = "No response from server.\n• Is Flask running?\n• Correct IP/port in api.js?\n• Same Wi-Fi network?";
      } else {
        message = `Request error: ${err.message}`;
      }

      setError(message);
      Alert.alert("Error", message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const onRefresh = () => {
    setRefreshing(true);
    loadUsers();
  };

  const handleDelete = (id, email) => {
    Alert.alert(
      "Delete Confirmation",
      `Delete user ${email}?\nThis action cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await api.post(`/admin/delete_user/${id}`);
              Alert.alert("Success", "User deleted");
              loadUsers(); // refresh list
            } catch (err) {
              console.error("Delete failed:", err);
              let msg = "Failed to delete user.";
              if (err.response?.status === 401) {
                msg = "Session expired. Please login again.";
              } else if (err.response?.status === 404) {
                msg += "\nDelete route not found.";
              }
              Alert.alert("Error", msg);
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  // ────────────────────────────────────────────────
  // LOADING STATE
  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#3b82f6" />
          <Text style={styles.loadingText}>Loading registered users...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // ────────────────────────────────────────────────
  // ERROR STATE
  if (error) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.centerContainer}>
          <Ionicons name="alert-circle-outline" size={64} color="#ef4444" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadUsers}>
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ────────────────────────────────────────────────
  // EMPTY STATE
  if (users.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.centerContainer}>
          <Ionicons name="people-outline" size={80} color="#cbd5e1" />
          <Text style={styles.emptyTitle}>No registered users yet</Text>
          <Text style={styles.emptySubtitle}>
            New users who register via the app or website{"\n"}will appear here.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // ────────────────────────────────────────────────
  // LIST VIEW
  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#3b82f6"]}
            tintColor="#3b82f6"
          />
        }
      >
        <View style={styles.header}>
          <Text style={styles.title}>Registered Users</Text>
          <Text style={styles.subtitle}>
            {users.length} user{users.length !== 1 ? "s" : ""} • Pull down to refresh
          </Text>
        </View>

        {users.map((user) => (
          <View key={user.id} style={styles.userCard}>
            <View style={styles.userInfo}>
              <Ionicons name="person-circle" size={52} color="#3b82f6" />
              <View style={styles.userDetails}>
                <Text style={styles.emailText} numberOfLines={1}>
                  {user.email}
                </Text>
                <Text style={styles.metaText}>
                  <Ionicons name="call-outline" size={14} /> {user.phone || "Not provided"}
                </Text>
                <Text style={styles.metaText}>
                  <Ionicons name="location-outline" size={14} /> {user.location || "Not set"}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => handleDelete(user.id, user.email)}
              activeOpacity={0.75}
            >
              <Ionicons name="trash-outline" size={24} color="#ffffff" />
            </TouchableOpacity>
          </View>
        ))}

        <View style={{ height: 60 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: "#0f172a",
  },
  subtitle: {
    fontSize: 14,
    color: "#64748b",
    marginTop: 6,
  },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    marginHorizontal: 16,
    marginVertical: 8,
    padding: 16,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  userInfo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  userDetails: {
    flex: 1,
    marginLeft: 14,
  },
  emailText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0f172a",
    marginBottom: 4,
  },
  metaText: {
    fontSize: 13,
    color: "#64748b",
    marginTop: 3,
  },
  deleteButton: {
    backgroundColor: "#ef4444",
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 16,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: "600",
    color: "#475569",
    marginTop: 24,
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: 15,
    color: "#94a3b8",
    marginTop: 12,
    textAlign: "center",
    lineHeight: 22,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: "#64748b",
  },
  errorText: {
    marginTop: 16,
    fontSize: 16,
    color: "#dc2626",
    textAlign: "center",
    lineHeight: 24,
  },
  retryButton: {
    marginTop: 28,
    backgroundColor: "#3b82f6",
    paddingVertical: 14,
    paddingHorizontal: 36,
    borderRadius: 12,
  },
  retryButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
});