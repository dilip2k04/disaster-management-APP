// src/screens/VolunteersScreen.js

import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
  Modal,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import api from "../api/api";

export default function VolunteersScreen({ navigation, route }) {
  const [volunteers, setVolunteers] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedVolunteer, setSelectedVolunteer] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    fullTime: 0,
    skilled: 0
  });
  
  // Check if this is admin view (from route params)
  const isAdmin = route.params?.isAdmin || false;

  const loadVolunteers = useCallback(async () => {
    setError(null);
    setLoading(true);

    try {
      // Use different endpoints based on admin status
      const endpoint = isAdmin ? "/api/admin/volunteers" : "/api/volunteers";
      console.log("Fetching from:", endpoint);
      
      const res = await api.get(endpoint);
      const data = res.data || [];
      setVolunteers(data);
      
      // Calculate stats
      setStats({
        total: data.length,
        fullTime: data.filter(v => v.availability === 'full-time').length,
        skilled: data.filter(v => v.skills && v.skills.length > 0).length
      });
      
    } catch (err) {
      console.error("Volunteers fetch failed:", err);

      let message = "Failed to load volunteers.";

      if (err.response) {
        if (err.response.status === 401 && isAdmin) {
          message = "Admin session expired. Please login again.";
          setTimeout(() => {
            navigation.navigate("AdminLogin");
          }, 1500);
        } else if (err.response.status === 404) {
          message = "API route not found. Please restart Flask server.";
        } else {
          message = `Server error (${err.response.status})`;
        }
      } else if (err.request) {
        message = "Cannot connect to server.\n• Is Flask running?\n• Check IP/port in api.js";
      }

      setError(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [navigation, isAdmin]);

  useEffect(() => {
    loadVolunteers();
  }, [loadVolunteers]);

  const onRefresh = () => {
    setRefreshing(true);
    loadVolunteers();
  };

  const handleDelete = (id, name) => {
    if (!isAdmin) return;
    
    Alert.alert(
      "Delete Volunteer",
      `Are you sure you want to remove ${name} from volunteers?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await api.delete(`/api/admin/delete_volunteer/${id}`);
              
              Alert.alert("Success", "Volunteer removed successfully");
              loadVolunteers();
            } catch (err) {
              console.error("Delete failed:", err);
              
              let msg = "Failed to delete volunteer.";
              if (err.response?.status === 401) {
                msg = "Session expired. Please login again.";
                navigation.navigate("AdminLogin");
              } else if (err.response?.status === 404) {
                msg = "Volunteer not found.";
              }
              
              Alert.alert("Error", msg);
            }
          },
        },
      ]
    );
  };

  const openVolunteerDetails = (volunteer) => {
    setSelectedVolunteer(volunteer);
    setModalVisible(true);
  };

  const renderStats = () => (
    <View style={styles.statsContainer}>
      <View style={styles.statCard}>
        <Text style={styles.statNumber}>{stats.total}</Text>
        <Text style={styles.statLabel}>Total Volunteers</Text>
      </View>
      <View style={styles.statCard}>
        <Text style={styles.statNumber}>{stats.fullTime}</Text>
        <Text style={styles.statLabel}>Full Time</Text>
      </View>
      <View style={styles.statCard}>
        <Text style={styles.statNumber}>{stats.skilled}</Text>
        <Text style={styles.statLabel}>Skilled</Text>
      </View>
    </View>
  );

  const renderVolunteerCard = ({ item }) => (
    <TouchableOpacity 
      style={styles.volunteerCard}
      onPress={() => openVolunteerDetails(item)}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        {item.profile_pic ? (
          <Image source={{ uri: item.profile_pic }} style={styles.profileImage} />
        ) : (
          <View style={styles.profilePlaceholder}>
            <Text style={styles.profileInitial}>
              {item.name?.charAt(0).toUpperCase() || "V"}
            </Text>
          </View>
        )}
        
        <View style={styles.volunteerInfo}>
          <Text style={styles.volunteerName}>{item.name}</Text>
          <View style={styles.infoRow}>
            <Ionicons name="mail-outline" size={14} color="#64748b" />
            <Text style={styles.infoText} numberOfLines={1}>{item.email}</Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="call-outline" size={14} color="#64748b" />
            <Text style={styles.infoText}>{item.phone || "No phone"}</Text>
          </View>
          <View style={styles.badgeContainer}>
            {item.skills && item.skills.length > 0 && (
              <View style={styles.skillBadge}>
                <Text style={styles.skillText}>{item.skills[0]}</Text>
              </View>
            )}
            <View style={styles.availabilityBadge}>
              <Text style={styles.availabilityText}>
                {item.availability === 'full-time' ? 'Full Time' : 
                 item.availability === 'part-time' ? 'Part Time' : 'On Call'}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {isAdmin && (
        <View style={styles.cardFooter}>
          <Text style={styles.joinDate}>
            Joined: {new Date(item.created_at).toLocaleDateString()}
          </Text>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => handleDelete(item.id, item.name)}
          >
            <Ionicons name="trash-outline" size={20} color="#ef4444" />
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
  );

  // Loading State
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#8b5cf6" />
          <Text style={styles.loadingText}>Loading volunteers...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Error State
  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#8b5cf6" />
          </TouchableOpacity>
          <Text style={styles.title}>Volunteers</Text>
          <TouchableOpacity 
            style={styles.refreshButton}
            onPress={loadVolunteers}
          >
            <Ionicons name="refresh" size={24} color="#8b5cf6" />
          </TouchableOpacity>
        </View>
        <View style={styles.centerContainer}>
          <Ionicons name="alert-circle-outline" size={64} color="#ef4444" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadVolunteers}>
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Empty State
  if (volunteers.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#8b5cf6" />
          </TouchableOpacity>
          <Text style={styles.title}>Volunteers</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TouchableOpacity 
              style={styles.refreshButton}
              onPress={onRefresh}
              disabled={refreshing}
            >
              <Ionicons 
                name="refresh" 
                size={24} 
                color={refreshing ? "#94a3b8" : "#8b5cf6"} 
              />
            </TouchableOpacity>
            {!isAdmin && (
              <TouchableOpacity 
                style={styles.addButton}
                onPress={() => navigation.navigate("VolunteerEnroll")}
              >
                <Ionicons name="add-circle" size={28} color="#8b5cf6" />
              </TouchableOpacity>
            )}
          </View>
        </View>
        <View style={styles.centerContainer}>
          <Ionicons name="people-outline" size={80} color="#cbd5e1" />
          <Text style={styles.emptyTitle}>No volunteers yet</Text>
          <Text style={styles.emptySubtitle}>
            Be the first one to join as a volunteer!
          </Text>
          {!isAdmin && (
            <TouchableOpacity 
              style={styles.enrollButton}
              onPress={() => navigation.navigate("VolunteerEnroll")}
            >
              <Text style={styles.enrollButtonText}>Enroll as Volunteer</Text>
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    );
  }

  // List View
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#8b5cf6" />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.title}>Volunteers</Text>
          <Text style={styles.subtitle}>{volunteers.length} registered</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity 
            style={styles.refreshButton}
            onPress={onRefresh}
            disabled={refreshing}
          >
            <Ionicons 
              name="refresh" 
              size={24} 
              color={refreshing ? "#94a3b8" : "#8b5cf6"} 
            />
          </TouchableOpacity>
          {!isAdmin && (
            <TouchableOpacity 
              style={styles.addButton}
              onPress={() => navigation.navigate("VolunteerEnroll")}
            >
              <Ionicons name="add-circle" size={28} color="#8b5cf6" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {renderStats()}

      <FlatList
        data={volunteers}
        renderItem={renderVolunteerCard}
        keyExtractor={(item) => item.id.toString()}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#8b5cf6"]}
            tintColor="#8b5cf6"
            title="Pull to refresh"
            titleColor="#8b5cf6"
          />
        }
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        ListFooterComponent={
          volunteers.length > 0 ? (
            <View style={styles.footer}>
              <Text style={styles.footerText}>
                Pull down to refresh • {volunteers.length} volunteers
              </Text>
            </View>
          ) : null
        }
      />

      {/* Volunteer Details Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Volunteer Profile</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            {selectedVolunteer && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.modalProfileSection}>
                  {selectedVolunteer.profile_pic ? (
                    <Image 
                      source={{ uri: selectedVolunteer.profile_pic }} 
                      style={styles.modalProfileImage} 
                    />
                  ) : (
                    <View style={styles.modalProfilePlaceholder}>
                      <Text style={styles.modalProfileInitial}>
                        {selectedVolunteer.name?.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                  )}
                  
                  <Text style={styles.modalName}>{selectedVolunteer.name}</Text>
                  <Text style={styles.modalAge}>Age: {selectedVolunteer.age || 'Not specified'}</Text>
                </View>

                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Contact Information</Text>
                  <View style={styles.modalInfoRow}>
                    <Ionicons name="mail-outline" size={20} color="#64748b" />
                    <Text style={styles.modalInfoText}>{selectedVolunteer.email}</Text>
                  </View>
                  <View style={styles.modalInfoRow}>
                    <Ionicons name="call-outline" size={20} color="#64748b" />
                    <Text style={styles.modalInfoText}>{selectedVolunteer.phone || 'Not provided'}</Text>
                  </View>
                </View>

                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Skills & Availability</Text>
                  <View style={styles.modalSkillsContainer}>
                    {selectedVolunteer.skills && selectedVolunteer.skills.length > 0 ? (
                      selectedVolunteer.skills.map((skill, index) => (
                        <View key={index} style={styles.modalSkillBadge}>
                          <Text style={styles.modalSkillText}>{skill}</Text>
                        </View>
                      ))
                    ) : (
                      <Text style={styles.modalNoInfo}>No skills listed</Text>
                    )}
                  </View>
                  <View style={styles.modalInfoRow}>
                    <Ionicons name="time-outline" size={20} color="#64748b" />
                    <Text style={styles.modalInfoText}>
                      Availability: {
                        selectedVolunteer.availability === 'full-time' ? 'Full Time' :
                        selectedVolunteer.availability === 'part-time' ? 'Part Time' : 'On Call'
                      }
                    </Text>
                  </View>
                </View>

                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Additional Information</Text>
                  <View style={styles.modalInfoRow}>
                    <Ionicons name="calendar-outline" size={20} color="#64748b" />
                    <Text style={styles.modalInfoText}>
                      Joined: {new Date(selectedVolunteer.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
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
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  backButton: {
    padding: 8,
  },
  headerTitleContainer: {
    flex: 1,
    marginLeft: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#0f172a",
  },
  subtitle: {
    fontSize: 13,
    color: "#64748b",
    marginTop: 2,
  },
  refreshButton: {
    padding: 8,
    marginRight: 4,
  },
  addButton: {
    padding: 8,
  },
  statsContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  statCard: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  statNumber: {
    fontSize: 20,
    fontWeight: '700',
    color: '#8b5cf6',
  },
  statLabel: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 4,
    textTransform: 'uppercase',
  },
  listContainer: {
    padding: 16,
    paddingBottom: 8,
  },
  volunteerCard: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  profileImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  profilePlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#8b5cf6",
    justifyContent: "center",
    alignItems: "center",
  },
  profileInitial: {
    color: "#ffffff",
    fontSize: 24,
    fontWeight: "bold",
  },
  volunteerInfo: {
    flex: 1,
    marginLeft: 12,
  },
  volunteerName: {
    fontSize: 18,
    fontWeight: "600",
    color: "#0f172a",
    marginBottom: 4,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  infoText: {
    fontSize: 13,
    color: "#64748b",
    marginLeft: 6,
    flex: 1,
  },
  badgeContainer: {
    flexDirection: "row",
    marginTop: 6,
    gap: 6,
  },
  skillBadge: {
    backgroundColor: "#ede9fe",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  skillText: {
    color: "#8b5cf6",
    fontSize: 11,
    fontWeight: "600",
  },
  availabilityBadge: {
    backgroundColor: "#dbeafe",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  availabilityText: {
    color: "#2563eb",
    fontSize: 11,
    fontWeight: "600",
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
  },
  joinDate: {
    fontSize: 12,
    color: "#94a3b8",
    fontStyle: "italic",
  },
  deleteButton: {
    padding: 8,
  },
  footer: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#94a3b8',
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#475569",
    marginTop: 16,
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#94a3b8",
    marginTop: 8,
    textAlign: "center",
    lineHeight: 20,
  },
  enrollButton: {
    marginTop: 24,
    backgroundColor: "#8b5cf6",
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
  },
  enrollButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
  loadingText: {
    marginTop: 16,
    fontSize: 15,
    color: "#64748b",
  },
  errorText: {
    marginTop: 16,
    fontSize: 15,
    color: "#dc2626",
    textAlign: "center",
    lineHeight: 22,
  },
  retryButton: {
    marginTop: 24,
    backgroundColor: "#8b5cf6",
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 12,
  },
  retryButtonText: {
    color: "white",
    fontSize: 15,
    fontWeight: "600",
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "90%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#0f172a",
  },
  modalBody: {
    padding: 20,
  },
  modalProfileSection: {
    alignItems: "center",
    marginBottom: 24,
  },
  modalProfileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 12,
  },
  modalProfilePlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#8b5cf6",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  modalProfileInitial: {
    color: "#ffffff",
    fontSize: 40,
    fontWeight: "bold",
  },
  modalName: {
    fontSize: 24,
    fontWeight: "700",
    color: "#0f172a",
    marginBottom: 4,
  },
  modalAge: {
    fontSize: 16,
    color: "#64748b",
  },
  modalSection: {
    marginBottom: 24,
  },
  modalSectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0f172a",
    marginBottom: 12,
  },
  modalInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  modalInfoText: {
    fontSize: 15,
    color: "#334155",
    marginLeft: 12,
  },
  modalSkillsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 12,
  },
  modalSkillBadge: {
    backgroundColor: "#ede9fe",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    marginBottom: 8,
  },
  modalSkillText: {
    color: "#8b5cf6",
    fontSize: 13,
    fontWeight: "600",
  },
  modalNoInfo: {
    fontSize: 14,
    color: "#94a3b8",
    fontStyle: "italic",
  },
});