// src/screens/MissingPersonsScreen.js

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
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import DateTimePicker from "@react-native-community/datetimepicker";
import api from "../api/api";

export default function MissingPersonsScreen({ navigation }) {
  const [missingPersons, setMissingPersons] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  
  // Stats
  const [stats, setStats] = useState({
    total: 0,
    locations: 0,
    active: 0
  });

  // Form state for reporting
  const [formData, setFormData] = useState({
    name: "",
    age: "",
    gender: "",
    location: "",
    date_seen: new Date(),
    description: "",
    notes: "",
    reporter_name: "",
    reporter_contact: "",
    reporter_relation: "",
  });
  
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadMissingPersons = useCallback(async () => {
    setError(null);
    setLoading(true);

    try {
      console.log("Fetching missing persons from API...");
      const res = await api.get("/api/missing-persons");
      console.log("API Response:", res.status, res.data);
      
      const data = res.data || [];
      setMissingPersons(data);
      
      // Calculate stats
      const uniqueLocations = [...new Set(data.map(p => p.location))];
      const activeCases = data.filter(p => p.status === 'active').length;
      
      setStats({
        total: data.length,
        locations: uniqueLocations.length,
        active: activeCases
      });
      
    } catch (err) {
      console.error("Missing persons fetch failed:", err);
      
      let message = "Failed to load missing persons reports.";
      
      if (err.response) {
        console.log("Error response status:", err.response.status);
        console.log("Error response data:", err.response.data);
        
        if (err.response.status === 404) {
          message = "API route not found. Please restart Flask server.";
        } else if (err.response.status === 500) {
          message = "Server error. Check Flask logs.";
        } else {
          message = `Server error (${err.response.status})`;
        }
      } else if (err.request) {
        console.log("No response received. Request:", err.request);
        message = "Cannot connect to server.\n• Is Flask running on port 5000?\n• Check IP address in api.js";
      } else {
        console.log("Error message:", err.message);
        message = `Error: ${err.message}`;
      }
      
      setError(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadMissingPersons();
  }, [loadMissingPersons]);

  const onRefresh = () => {
    setRefreshing(true);
    loadMissingPersons();
  };

  const openDetails = (person) => {
    setSelectedPerson(person);
    setModalVisible(true);
  };

  const handleImagePick = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant camera roll permissions to upload a photo.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setSelectedImage(result.assets[0]);
    }
  };

  const handleSubmitReport = async () => {
    // Validate required fields
    if (!formData.name || !formData.age || !formData.gender || 
        !formData.location || !formData.description || 
        !formData.reporter_name || !formData.reporter_contact || 
        !formData.reporter_relation) {
      Alert.alert("Error", "Please fill all required fields");
      return;
    }

    setSubmitting(true);

    try {
      const form = new FormData();
      
      // Append all form fields
      Object.keys(formData).forEach(key => {
        if (key === 'date_seen') {
          form.append(key, formData[key].toISOString().split('T')[0]);
        } else {
          form.append(key, formData[key]);
        }
      });

      // Append image if selected
      if (selectedImage) {
        const filename = selectedImage.uri.split('/').pop();
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : 'image/jpeg';
        
        form.append('photo', {
          uri: selectedImage.uri,
          type: type,
          name: filename,
        });
      }

      console.log("Submitting report...");
      const response = await api.post('/report-missing', form, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Accept': 'application/json',
        },
      });

      console.log("Submit response:", response.status, response.data);

      if (response.status === 201 || response.status === 200) {
        Alert.alert(
          "Success 🕵️",
          "Missing person report has been submitted to the forensic database.",
          [
            {
              text: "OK",
              onPress: () => {
                setShowReportModal(false);
                resetForm();
                loadMissingPersons();
              },
            },
          ]
        );
      }
    } catch (error) {
      console.error("Submit error:", error);
      
      // Check if we got a response with error message
      if (error.response?.data?.error) {
        Alert.alert("Error", error.response.data.error);
      } else if (error.response?.data && typeof error.response.data === 'string') {
        // If we got HTML back
        Alert.alert("Error", "Server returned an error page. Check Flask logs.");
      } else {
        Alert.alert("Error", "Failed to submit report. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      age: "",
      gender: "",
      location: "",
      date_seen: new Date(),
      description: "",
      notes: "",
      reporter_name: "",
      reporter_contact: "",
      reporter_relation: "",
    });
    setSelectedImage(null);
  };

  const getTimeAgo = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const renderStats = () => (
    <View style={styles.statsContainer}>
      <View style={styles.statCard}>
        <Ionicons name="people" size={24} color="#ef4444" />
        <Text style={styles.statNumber}>{stats.total}</Text>
        <Text style={styles.statLabel}>Total Cases</Text>
      </View>
      <View style={styles.statCard}>
        <Ionicons name="location" size={24} color="#3b82f6" />
        <Text style={styles.statNumber}>{stats.locations}</Text>
        <Text style={styles.statLabel}>Locations</Text>
      </View>
      <View style={styles.statCard}>
        <Ionicons name="alert-circle" size={24} color="#f59e0b" />
        <Text style={styles.statNumber}>{stats.active}</Text>
        <Text style={styles.statLabel}>Active</Text>
      </View>
    </View>
  );

  const renderPersonCard = ({ item }) => (
    <TouchableOpacity 
      style={styles.personCard}
      onPress={() => openDetails(item)}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        {item.photo_url ? (
          <Image source={{ uri: item.photo_url }} style={styles.personImage} />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Ionicons name="person" size={30} color="#94a3b8" />
          </View>
        )}
        
        <View style={styles.personInfo}>
          <Text style={styles.personName}>{item.name}</Text>
          <View style={styles.detailRow}>
            <Ionicons name="person-outline" size={14} color="#64748b" />
            <Text style={styles.detailText}>
              {item.age} yrs • {item.gender}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="location-outline" size={14} color="#64748b" />
            <Text style={styles.detailText} numberOfLines={1}>
              {item.location}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="calendar-outline" size={14} color="#64748b" />
            <Text style={styles.detailText}>
              Missing: {new Date(item.date_seen).toLocaleDateString()}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.cardFooter}>
        <View style={styles.reporterInfo}>
          <Ionicons name="megaphone-outline" size={12} color="#8b5cf6" />
          <Text style={styles.reporterText} numberOfLines={1}>
            Reported by: {item.reporter_name}
          </Text>
        </View>
        <Text style={styles.timeAgo}>{getTimeAgo(item.created_at)}</Text>
      </View>
      
      {item.status === 'active' && (
        <View style={styles.activeBadge}>
          <Text style={styles.activeBadgeText}>ACTIVE</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  // Loading State
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#ef4444" />
          <Text style={styles.loadingText}>Loading missing persons reports...</Text>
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
            <Ionicons name="arrow-back" size={24} color="#ef4444" />
          </TouchableOpacity>
          <Text style={styles.title}>Missing Persons</Text>
          <TouchableOpacity 
            style={styles.refreshButton}
            onPress={loadMissingPersons}
          >
            <Ionicons name="refresh" size={24} color="#ef4444" />
          </TouchableOpacity>
        </View>
        <View style={styles.centerContainer}>
          <Ionicons name="alert-circle-outline" size={64} color="#ef4444" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadMissingPersons}>
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Empty State
  if (missingPersons.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#ef4444" />
          </TouchableOpacity>
          <Text style={styles.title}>Missing Persons</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TouchableOpacity 
              style={styles.refreshButton}
              onPress={loadMissingPersons}
            >
              <Ionicons name="refresh" size={24} color="#ef4444" />
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.reportButton}
              onPress={() => setShowReportModal(true)}
            >
              <Ionicons name="add-circle" size={28} color="#ef4444" />
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.centerContainer}>
          <Ionicons name="alert-circle-outline" size={80} color="#cbd5e1" />
          <Text style={styles.emptyTitle}>No missing persons reported</Text>
          <Text style={styles.emptySubtitle}>
            If you know someone who is missing, please report them.
          </Text>
          <TouchableOpacity 
            style={styles.reportNowButton}
            onPress={() => setShowReportModal(true)}
          >
            <Text style={styles.reportNowButtonText}>Report Missing Person</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // List View
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#ef4444" />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.title}>Missing Persons</Text>
          <Text style={styles.subtitle}>{missingPersons.length} reports</Text>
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
              color={refreshing ? "#94a3b8" : "#ef4444"} 
            />
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.reportButton}
            onPress={() => setShowReportModal(true)}
          >
            <Ionicons name="add-circle" size={28} color="#ef4444" />
          </TouchableOpacity>
        </View>
      </View>

      {renderStats()}

      <FlatList
        data={missingPersons}
        renderItem={renderPersonCard}
        keyExtractor={(item) => item.id.toString()}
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
        ListFooterComponent={
          missingPersons.length > 0 ? (
            <View style={styles.footer}>
              <Text style={styles.footerText}>
                Pull down to refresh • {missingPersons.length} cases
              </Text>
            </View>
          ) : null
        }
      />

      {/* Details Modal - Keep as is */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        {/* ... details modal content ... */}
      </Modal>

      {/* Report Modal */}
      <Modal
        visible={showReportModal}
        animationType="slide"
        onRequestClose={() => setShowReportModal(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowReportModal(false)} style={styles.closeButton}>
              <Ionicons name="close" size={28} color="#ef4444" />
            </TouchableOpacity>
            <Text style={styles.modalHeaderTitle}>Report Missing Person</Text>
            <View style={{ width: 40 }} />
          </View>

          <ScrollView 
            style={styles.modalForm}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.modalFormContent}
          >
            {/* ... form content ... */}
            <Text style={styles.formSectionTitle}>Personal Information</Text>
            
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Full Name <Text style={styles.requiredStar}>*</Text></Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="person-outline" size={20} color="#ef4444" style={styles.inputIcon} />
                <TextInput
                  style={styles.formInput}
                  value={formData.name}
                  onChangeText={(text) => setFormData({...formData, name: text})}
                  placeholder="Enter full name"
                  placeholderTextColor="#94a3b8"
                />
              </View>
            </View>

            <View style={styles.formRow}>
              <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
                <Text style={styles.formLabel}>Age <Text style={styles.requiredStar}>*</Text></Text>
                <View style={styles.inputWrapper}>
                  <Ionicons name="calendar-outline" size={20} color="#ef4444" style={styles.inputIcon} />
                  <TextInput
                    style={styles.formInput}
                    value={formData.age}
                    onChangeText={(text) => setFormData({...formData, age: text})}
                    placeholder="Age"
                    placeholderTextColor="#94a3b8"
                    keyboardType="numeric"
                    maxLength={3}
                  />
                </View>
              </View>
              <View style={[styles.formGroup, { flex: 1, marginLeft: 8 }]}>
                <Text style={styles.formLabel}>Gender <Text style={styles.requiredStar}>*</Text></Text>
                <View style={styles.inputWrapper}>
                  <Ionicons name="male-female-outline" size={20} color="#ef4444" style={styles.inputIcon} />
                  <TextInput
                    style={styles.formInput}
                    value={formData.gender}
                    onChangeText={(text) => setFormData({...formData, gender: text})}
                    placeholder="Gender"
                    placeholderTextColor="#94a3b8"
                  />
                </View>
              </View>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Location Last Seen <Text style={styles.requiredStar}>*</Text></Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="location-outline" size={20} color="#ef4444" style={styles.inputIcon} />
                <TextInput
                  style={styles.formInput}
                  value={formData.location}
                  onChangeText={(text) => setFormData({...formData, location: text})}
                  placeholder="City, area, landmark"
                  placeholderTextColor="#94a3b8"
                />
              </View>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Date Last Seen <Text style={styles.requiredStar}>*</Text></Text>
              <TouchableOpacity 
                style={styles.datePickerButton}
                onPress={() => setShowDatePicker(true)}
              >
                <Ionicons name="calendar" size={20} color="#ef4444" />
                <Text style={styles.dateText}>
                  {formData.date_seen.toLocaleDateString()}
                </Text>
              </TouchableOpacity>
            </View>

            {showDatePicker && (
              <DateTimePicker
                value={formData.date_seen}
                mode="date"
                display="default"
                onChange={(event, selectedDate) => {
                  setShowDatePicker(false);
                  if (selectedDate) {
                    setFormData({...formData, date_seen: selectedDate});
                  }
                }}
                maximumDate={new Date()}
              />
            )}

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Physical Description <Text style={styles.requiredStar}>*</Text></Text>
              <View style={styles.textAreaWrapper}>
                <TextInput
                  style={[styles.formInput, styles.textArea]}
                  value={formData.description}
                  onChangeText={(text) => setFormData({...formData, description: text})}
                  placeholder="Height, build, clothing, distinguishing features..."
                  placeholderTextColor="#94a3b8"
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </View>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Additional Notes</Text>
              <View style={styles.textAreaWrapper}>
                <TextInput
                  style={[styles.formInput, styles.textArea]}
                  value={formData.notes}
                  onChangeText={(text) => setFormData({...formData, notes: text})}
                  placeholder="Any other helpful information..."
                  placeholderTextColor="#94a3b8"
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>
            </View>

            <Text style={[styles.formSectionTitle, { marginTop: 16 }]}>Reporter Information</Text>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Your Name <Text style={styles.requiredStar}>*</Text></Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="person-outline" size={20} color="#ef4444" style={styles.inputIcon} />
                <TextInput
                  style={styles.formInput}
                  value={formData.reporter_name}
                  onChangeText={(text) => setFormData({...formData, reporter_name: text})}
                  placeholder="Full name"
                  placeholderTextColor="#94a3b8"
                />
              </View>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Contact Number <Text style={styles.requiredStar}>*</Text></Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="call-outline" size={20} color="#ef4444" style={styles.inputIcon} />
                <TextInput
                  style={styles.formInput}
                  value={formData.reporter_contact}
                  onChangeText={(text) => setFormData({...formData, reporter_contact: text})}
                  placeholder="Phone number"
                  placeholderTextColor="#94a3b8"
                  keyboardType="phone-pad"
                />
              </View>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Relationship <Text style={styles.requiredStar}>*</Text></Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="people-outline" size={20} color="#ef4444" style={styles.inputIcon} />
                <TextInput
                  style={styles.formInput}
                  value={formData.reporter_relation}
                  onChangeText={(text) => setFormData({...formData, reporter_relation: text})}
                  placeholder="e.g., Father, Friend, Colleague"
                  placeholderTextColor="#94a3b8"
                />
              </View>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Photo (Optional)</Text>
              <TouchableOpacity style={styles.imagePickerButton} onPress={handleImagePick}>
                <Ionicons name="camera" size={24} color="#ef4444" />
                <Text style={styles.imagePickerText}>
                  {selectedImage ? 'Change Photo' : 'Upload Photo'}
                </Text>
              </TouchableOpacity>
              {selectedImage && (
                <View style={styles.imagePreviewContainer}>
                  <Image source={{ uri: selectedImage.uri }} style={styles.imagePreview} />
                  <TouchableOpacity 
                    style={styles.removeImageButton}
                    onPress={() => setSelectedImage(null)}
                  >
                    <Ionicons name="close-circle" size={24} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              )}
            </View>

            <TouchableOpacity 
              style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
              onPress={handleSubmitReport}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="send" size={20} color="#fff" />
                  <Text style={styles.submitButtonText}>Submit Report</Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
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
  reportButton: {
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
    color: '#0f172a',
    marginTop: 4,
  },
  statLabel: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
    textTransform: 'uppercase',
  },
  listContainer: {
    padding: 16,
  },
  personCard: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    position: 'relative',
  },
  activeBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: '#ef4444',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  activeBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  cardHeader: {
    flexDirection: "row",
  },
  personImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
  },
  imagePlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 12,
    backgroundColor: "#f1f5f9",
    justifyContent: "center",
    alignItems: "center",
  },
  personInfo: {
    flex: 1,
    marginLeft: 12,
  },
  personName: {
    fontSize: 18,
    fontWeight: "600",
    color: "#0f172a",
    marginBottom: 4,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  detailText: {
    fontSize: 13,
    color: "#64748b",
    marginLeft: 6,
    flex: 1,
  },
  cardFooter: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
  },
  reporterInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  reporterText: {
    fontSize: 12,
    color: "#8b5cf6",
    marginLeft: 4,
    fontWeight: "500",
    flex: 1,
  },
  timeAgo: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 4,
    textAlign: "right",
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
  reportNowButton: {
    marginTop: 24,
    backgroundColor: "#ef4444",
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
  },
  reportNowButtonText: {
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
    backgroundColor: "#ef4444",
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 12,
  },
  retryButtonText: {
    color: "white",
    fontSize: 15,
    fontWeight: "600",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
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
  modalImage: {
    width: "100%",
    height: 200,
    borderRadius: 12,
    marginBottom: 20,
  },
  detailSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0f172a",
    marginBottom: 12,
  },
  detailItem: {
    flexDirection: "row",
    marginBottom: 8,
  },
  detailLabel: {
    width: 100,
    fontSize: 14,
    color: "#64748b",
    fontWeight: "500",
  },
  detailValue: {
    flex: 1,
    fontSize: 14,
    color: "#0f172a",
  },
  descriptionText: {
    fontSize: 14,
    color: "#334155",
    lineHeight: 20,
  },
  notesText: {
    fontSize: 14,
    color: "#64748b",
    fontStyle: "italic",
    lineHeight: 20,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: "#fff",
  },
  modalHeaderTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0f172a",
  },
  modalForm: {
    flex: 1,
    padding: 20,
  },
  modalFormContent: {
    paddingBottom: 40,
  },
  formSectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0f172a",
    marginBottom: 16,
  },
  formGroup: {
    marginBottom: 16,
  },
  formRow: {
    flexDirection: "row",
    marginBottom: 16,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#334155",
    marginBottom: 8,
  },
  closeButton: {
    padding: 8,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  requiredStar: {
    color: '#ef4444',
    fontSize: 14,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  textAreaWrapper: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 8,
  },
  formInput: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 15,
    color: "#0f172a",
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: "top",
    paddingTop: 14,
  },
  datePickerButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  dateText: {
    fontSize: 15,
    color: "#0f172a",
  },
  imagePickerButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    padding: 16,
    gap: 8,
    borderStyle: "dashed",
  },
  imagePickerText: {
    fontSize: 15,
    color: "#ef4444",
    fontWeight: "500",
  },
  imagePreviewContainer: {
    marginTop: 12,
    alignItems: "center",
    position: "relative",
  },
  imagePreview: {
    width: 120,
    height: 120,
    borderRadius: 12,
  },
  removeImageButton: {
    position: "absolute",
    top: -8,
    right: -8,
    backgroundColor: "#fff",
    borderRadius: 12,
  },
  submitButton: {
    backgroundColor: "#ef4444",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 18,
    borderRadius: 12,
    marginTop: 24,
    marginBottom: 40,
    gap: 8,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
});