import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  Platform,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import api from "../api/api";

export default function SendAlertScreen({ navigation }) {
  const [type, setType] = useState("");
  const [location, setLocation] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [date, setDate] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [mode, setMode] = useState("date");

  // For displaying selected date/time
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState(new Date());

  /* ================= PICKER ================= */

  const openDate = () => {
    setMode("date");
    setShowPicker(true);
  };

  const openTime = () => {
    setMode("time");
    setShowPicker(true);
  };

  const onChange = (_, selected) => {
    setShowPicker(false);
    
    if (selected) {
      if (mode === "date") {
        // Update date while preserving time
        const newDate = new Date(selected);
        newDate.setHours(selectedTime.getHours());
        newDate.setMinutes(selectedTime.getMinutes());
        setSelectedDate(newDate);
        setDate(newDate);
      } else {
        // Update time while preserving date
        const newTime = new Date(selectedDate);
        newTime.setHours(selected.getHours());
        newTime.setMinutes(selected.getMinutes());
        setSelectedTime(newTime);
        setDate(newTime);
      }
    }
  };

  /* ================= FORMAT DATETIME ================= */

  const formatDateTime = () => {
    return `${selectedDate.toDateString()} ${selectedTime.toLocaleTimeString()}`;
  };

  /* ================= SEND ALERT ================= */

  const send = async () => {
    // Validate inputs
    if (!type.trim()) {
      Alert.alert("Error", "Please enter disaster type");
      return;
    }
    
    if (!location.trim()) {
      Alert.alert("Error", "Please enter location");
      return;
    }
    
    if (!message.trim()) {
      Alert.alert("Error", "Please enter alert message");
      return;
    }

    setLoading(true);

    try {
      // Create form data
      const formData = new URLSearchParams();
      formData.append("title", type.trim());
      formData.append("message", message.trim());
      formData.append("location", location.trim());
      
      // Optional: You can add datetime if your backend supports it
      // formData.append("datetime", date.toISOString());

      console.log("Sending alert:", {
        title: type,
        message: message,
        location: location
      });

      const res = await api.post("/admin/add_alert", formData.toString(), {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        validateStatus: (status) => status < 500, // Don't throw on 4xx errors
      });

      console.log("Response:", res.status, res.data);

      // Check if redirected to login (session expired)
      if (res.status === 302 || res.request?.responseURL?.includes("login")) {
        Alert.alert(
          "Session Expired",
          "Your admin session has expired. Please login again.",
          [
            { 
              text: "Login", 
              onPress: () => navigation.navigate("AdminLogin") 
            }
          ]
        );
        return;
      }

      // Check for error responses
      if (res.status === 401) {
        Alert.alert(
          "Unauthorized",
          "You need to be logged in as admin to send alerts.",
          [
            { 
              text: "Login", 
              onPress: () => navigation.navigate("AdminLogin") 
            }
          ]
        );
        return;
      }

      if (res.status === 403) {
        Alert.alert("Forbidden", "You don't have permission to send alerts.");
        return;
      }

      if (res.status !== 200) {
        Alert.alert("Error", `Server returned status ${res.status}`);
        return;
      }

      // Success
      Alert.alert(
        "✅ Success",
        "Alert sent successfully! Users will receive notifications.",
        [{ text: "OK" }]
      );

      // Clear form
      setType("");
      setLocation("");
      setMessage("");
      setSelectedDate(new Date());
      setSelectedTime(new Date());
      setDate(new Date());

    } catch (error) {
      console.error("Send alert error:", error);
      
      let errorMessage = "Something went wrong";
      
      if (error.response) {
        // Server responded with error
        errorMessage = `Server error: ${error.response.status}`;
        if (error.response.data?.error) {
          errorMessage = error.response.data.error;
        }
      } else if (error.request) {
        // Request made but no response
        errorMessage = "Network error. Please check your connection.";
      }
      
      Alert.alert("❌ Failed", errorMessage);
      
    } finally {
      setLoading(false);
    }
  };

  /* ================= UI ================= */

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity 
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color="#ef4444" />
          </TouchableOpacity>
          <Text style={styles.title}>Send Emergency Alert</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Alert Details</Text>
          
          <Input
            icon="warning-outline"
            placeholder="Disaster Type (e.g., Flood, Fire, Earthquake)"
            value={type}
            onChangeText={setType}
            editable={!loading}
          />

          <Input
            icon="location-outline"
            placeholder="Affected Location (City/Area)"
            value={location}
            onChangeText={setLocation}
            editable={!loading}
          />

          <View style={styles.dateTimeContainer}>
            <TouchableOpacity 
              style={[styles.dateBtn, loading && styles.disabled]} 
              onPress={openDate}
              disabled={loading}
            >
              <Ionicons name="calendar-outline" size={20} color="#ef4444" />
              <Text style={styles.dateText}>
                {selectedDate.toDateString()}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.dateBtn, loading && styles.disabled]} 
              onPress={openTime}
              disabled={loading}
            >
              <Ionicons name="time-outline" size={20} color="#ef4444" />
              <Text style={styles.dateText}>
                {selectedTime.toLocaleTimeString([], { 
                  hour: '2-digit', 
                  minute: '2-digit',
                  hour12: true 
                })}
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Alert Message</Text>
          <TextInput
            placeholder="Describe the situation, safety instructions, etc..."
            multiline
            numberOfLines={4}
            style={styles.messageInput}
            value={message}
            onChangeText={setMessage}
            editable={!loading}
            textAlignVertical="top"
          />

          <View style={styles.infoBox}>
            <Ionicons name="information-circle-outline" size={20} color="#3b82f6" />
            <Text style={styles.infoText}>
              This alert will be sent to all users in {location || "the selected location"}
            </Text>
          </View>

          <TouchableOpacity 
            style={[styles.sendBtn, loading && styles.disabledBtn]} 
            onPress={send}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Ionicons name="send" size={18} color="#fff" />
                <Text style={styles.sendText}>Send Alert Now</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.previewCard}>
          <Text style={styles.previewTitle}>Alert Preview</Text>
          <View style={styles.previewContent}>
            <Text style={styles.previewType}>
              {type || "Disaster Type"}
            </Text>
            <Text style={styles.previewLocation}>
              <Ionicons name="location" size={12} /> {location || "Location"}
            </Text>
            <Text style={styles.previewTime}>
              <Ionicons name="time" size={12} /> {formatDateTime()}
            </Text>
            <Text style={styles.previewMessage}>
              {message || "Your message will appear here..."}
            </Text>
          </View>
        </View>
      </ScrollView>

      {showPicker && (
        <DateTimePicker
          value={mode === "date" ? selectedDate : selectedTime}
          mode={mode}
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={onChange}
        />
      )}
    </SafeAreaView>
  );
}

/* ================= REUSABLE INPUT ================= */

const Input = ({ icon, editable = true, ...props }) => (
  <View style={[styles.inputRow, !editable && styles.disabled]}>
    <Ionicons name={icon} size={20} color="#ef4444" />
    <TextInput 
      style={[styles.input, !editable && styles.disabledText]} 
      placeholderTextColor="#9ca3af"
      editable={editable}
      {...props} 
    />
  </View>
);

/* ================= STYLES ================= */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f3f4f6",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1f2937",
  },
  card: {
    backgroundColor: "#fff",
    margin: 16,
    padding: 20,
    borderRadius: 16,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#4b5563",
    marginBottom: 16,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    marginBottom: 16,
    paddingHorizontal: 12,
    backgroundColor: "#f9fafb",
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 10,
    fontSize: 15,
    color: "#1f2937",
  },
  dateTimeContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  dateBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    padding: 12,
    marginHorizontal: 4,
    backgroundColor: "#f9fafb",
  },
  dateText: {
    marginLeft: 8,
    color: "#4b5563",
    fontSize: 14,
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    color: "#4b5563",
    marginBottom: 8,
  },
  messageInput: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
    backgroundColor: "#f9fafb",
    minHeight: 100,
    marginBottom: 16,
  },
  infoBox: {
    flexDirection: "row",
    backgroundColor: "#eff6ff",
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
    alignItems: "center",
  },
  infoText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 13,
    color: "#1e40af",
  },
  sendBtn: {
    flexDirection: "row",
    backgroundColor: "#ef4444",
    padding: 16,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    elevation: 2,
  },
  sendText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
    marginLeft: 8,
  },
  disabled: {
    opacity: 0.5,
  },
  disabledBtn: {
    backgroundColor: "#9ca3af",
  },
  disabledText: {
    color: "#9ca3af",
  },
  previewCard: {
    backgroundColor: "#fff",
    margin: 16,
    marginTop: 0,
    padding: 20,
    borderRadius: 16,
    elevation: 2,
  },
  previewTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#6b7280",
    marginBottom: 12,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  previewContent: {
    backgroundColor: "#f3f4f6",
    padding: 16,
    borderRadius: 12,
  },
  previewType: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#ef4444",
    marginBottom: 8,
    textTransform: "capitalize",
  },
  previewLocation: {
    fontSize: 14,
    color: "#4b5563",
    marginBottom: 4,
  },
  previewTime: {
    fontSize: 14,
    color: "#4b5563",
    marginBottom: 8,
  },
  previewMessage: {
    fontSize: 14,
    color: "#1f2937",
    lineHeight: 20,
  },
});