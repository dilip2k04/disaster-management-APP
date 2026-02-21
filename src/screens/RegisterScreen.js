import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import api from "../api/api";

export default function RegisterScreen({ navigation }) {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState(""); // only the 10-digit part
  const [location, setLocation] = useState("");
  const [loading, setLoading] = useState(false);

  // ────────────────────────────────────────────────
  // Handle phone input – enforce +91 prefix
  // ────────────────────────────────────────────────
  const handlePhoneChange = (text) => {
    // Remove any non-digit characters
    const digits = text.replace(/\D/g, "");

    // Limit to 10 digits only
    if (digits.length <= 10) {
      setPhone(digits);
    }
  };

  // Full phone number with +91 prefix (used for API and display)
  const fullPhone = phone ? `${phone}` : "";

  const register = async () => {
    // Basic client-side validation
    if (!email || !phone || !location) {
      Alert.alert("Missing Fields", "Please fill in all fields.");
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();
    const trimmedLocation = location.trim();

    if (!trimmedEmail.includes("@") || !trimmedEmail.includes(".")) {
      Alert.alert("Invalid Email", "Please enter a valid email address.");
      return;
    }

    if (trimmedPhone.length !== 10 || !/^\d{10}$/.test(trimmedPhone)) {
      Alert.alert("Invalid Phone", "Please enter a valid 10-digit phone number.");
      return;
    }

    if (trimmedLocation.length < 2) {
      Alert.alert("Invalid Location", "Please enter a valid city or area.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/register", {
        email: trimmedEmail,
        phone: fullPhone, // Send +91 + number to backend
        location: trimmedLocation,
      });

      Alert.alert(
        "Success",
        response.data?.message || "Registered successfully! You'll now receive alerts."
      );

      // Clear fields and navigate
      setEmail("");
      setPhone("");
      setLocation("");
      navigation.navigate("Alerts");

    } catch (error) {
      console.error("Registration error:", error.response?.data || error.message);

      let errorMessage = "Registration failed. Please try again.";

      if (error.response) {
        const status = error.response.status;
        const data = error.response.data;

        if (status === 409 || data?.includes("already registered")) {
          errorMessage = "This email is already registered.";
        } else if (status === 400) {
          errorMessage = data?.error || "Invalid input. Please check your details.";
        } else if (status === 500) {
          errorMessage = "Server error. Please try again later.";
        }
      } else if (error.message.includes("Network")) {
        errorMessage = "Network error. Check your internet connection.";
      }

      Alert.alert("Error", errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
      keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.logo}>🚨</Text>
          <Text style={styles.title}>Safety Bridge</Text>
          <Text style={styles.subtitle}>
            Register to receive emergency alerts
          </Text>
        </View>

        {/* Form Card */}
        <View style={styles.card}>
          {/* Email */}
          <TextInput
            placeholder="📧 Email"
            placeholderTextColor="#999"
            style={styles.input}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={email}
            onChangeText={setEmail}
            editable={!loading}
          />

          {/* Phone with +91 prefix */}
          <View style={styles.phoneContainer}>
            <Text style={styles.phonePrefix}>+91</Text>
            <TextInput
              placeholder="Phone Number (10 digits)"
              placeholderTextColor="#999"
              style={styles.phoneInput}
              keyboardType="phone-pad"
              maxLength={10}
              value={phone}
              onChangeText={handlePhoneChange}
              editable={!loading}
            />
          </View>

          {/* Location */}
          <TextInput
            placeholder="📍 Location (City / Area)"
            placeholderTextColor="#999"
            style={styles.input}
            value={location}
            onChangeText={setLocation}
            editable={!loading}
          />

          {/* Register Button */}
          <TouchableOpacity
            style={[styles.primaryBtn, loading && styles.btnDisabled]}
            onPress={register}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.btnText}>Register</Text>
            )}
          </TouchableOpacity>

          {/* Divider */}
          <View style={styles.divider}>
            <View style={styles.line} />
            <Text style={styles.orText}>OR</Text>
            <View style={styles.line} />
          </View>

          {/* Admin Login Link */}
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => navigation.navigate("Login")}
            disabled={loading}
          >
            <Text style={styles.secondaryText}>Admin Login</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: "#f3f4f6",
    justifyContent: "center",
    padding: 24,
  },
  header: {
    alignItems: "center",
    marginBottom: 40,
  },
  logo: {
    fontSize: 60,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#111827",
    marginTop: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#6b7280",
    marginTop: 8,
    textAlign: "center",
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 24,
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  input: {
    backgroundColor: "#f9fafb",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },

  // ────────────────────────────────────────────────
  // Phone Input with fixed +91 prefix
  // ────────────────────────────────────────────────
  phoneContainer: {
    flexDirection: "row",
    backgroundColor: "#f9fafb",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    marginBottom: 16,
    alignItems: "center",
    overflow: "hidden",
  },
  phonePrefix: {
    fontSize: 16,
    color: "#111827",
    fontWeight: "600",
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: "#e5e7eb",
    borderRightWidth: 1,
    borderRightColor: "#d1d5db",
  },
  phoneInput: {
    flex: 1,
    fontSize: 16,
    paddingHorizontal: 12,
    paddingVertical: 16,
  },

  primaryBtn: {
    backgroundColor: "#ef4444",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 8,
  },
  btnDisabled: {
    backgroundColor: "#fca5a5",
    opacity: 0.7,
  },
  btnText: {
    color: "#ffffff",
    fontWeight: "bold",
    fontSize: 16,
  },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 24,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: "#e5e7eb",
  },
  orText: {
    marginHorizontal: 16,
    color: "#9ca3af",
    fontSize: 14,
  },
  secondaryBtn: {
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#d1d5db",
    alignItems: "center",
  },
  secondaryText: {
    color: "#3b82f6",
    fontWeight: "600",
    fontSize: 16,
  },
});