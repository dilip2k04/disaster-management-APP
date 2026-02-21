// src/screens/VolunteerEnrollScreen.js

import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import api from "../api/api";

export default function VolunteerEnrollScreen({ navigation }) {
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  
  // Form data
  const [formData, setFormData] = useState({
    name: "",
    age: "",
    email: "",
    phone: "",
    skills: [],
    availability: "on-call",
  });

  const [selectedSkills, setSelectedSkills] = useState([]);

  const skillsList = [
    { id: "first-aid", name: "First Aid", icon: "medkit-outline" },
    { id: "rescue", name: "Water Rescue", icon: "water-outline" },
    { id: "fire", name: "Fire Safety", icon: "flame-outline" },
    { id: "cpr", name: "CPR", icon: "heart-outline" },
    { id: "comms", name: "Communications", icon: "radio-outline" },
    { id: "logistics", name: "Logistics", icon: "cube-outline" },
  ];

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

  const toggleSkill = (skillId) => {
    setSelectedSkills(prev => {
      if (prev.includes(skillId)) {
        return prev.filter(s => s !== skillId);
      } else {
        return [...prev, skillId];
      }
    });
  };

  const validateStep = () => {
    switch(currentStep) {
      case 1:
        if (!formData.name || !formData.age) {
          Alert.alert("Error", "Please fill in your name and age");
          return false;
        }
        if (parseInt(formData.age) < 16) {
          Alert.alert("Error", "You must be at least 16 years old to volunteer");
          return false;
        }
        return true;
      
      case 2:
        if (!formData.email || !formData.phone) {
          Alert.alert("Error", "Please fill in your contact information");
          return false;
        }
        if (!formData.email.includes('@') || !formData.email.includes('.')) {
          Alert.alert("Error", "Please enter a valid email address");
          return false;
        }
        const phoneDigits = formData.phone.replace(/\D/g, '');
        if (phoneDigits.length < 10) {
          Alert.alert("Error", "Please enter a valid 10-digit phone number");
          return false;
        }
        return true;
      
      default:
        return true;
    }
  };

  const nextStep = () => {
    if (validateStep()) {
      setCurrentStep(prev => Math.min(prev + 1, 4));
    }
  };

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleSubmit = async () => {
    setLoading(true);

    try {
      const form = new FormData();
      form.append("name", formData.name);
      form.append("age", formData.age);
      form.append("email", formData.email);
      form.append("phone", formData.phone);
      form.append("skills", selectedSkills.join(","));
      form.append("availability", formData.availability);

      if (selectedImage) {
        const filename = selectedImage.uri.split('/').pop();
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : 'image/jpeg';
        
        form.append("profile_pic", {
          uri: selectedImage.uri,
          type: type,
          name: filename,
        });
      }

      console.log("Submitting form data...");
      
      const response = await api.post("/volunteer/enroll", form, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      if (response.status === 200) {
        Alert.alert(
          "Success! 🎉",
          "Welcome to the team! Your volunteer profile has been created.",
          [
            {
              text: "View Volunteers",
              onPress: () => navigation.navigate("Volunteers", { isAdmin: false }),
            },
          ]
        );
      }
    } catch (error) {
      console.error("Enrollment error:", error);
      Alert.alert(
        "Error",
        error.response?.data?.error || "Failed to enroll. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Personal Information</Text>
      <Text style={styles.stepSubtitle}>Step 1 of 4</Text>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Full Name *</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="person-outline" size={20} color="#8b5cf6" style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            value={formData.name}
            onChangeText={(text) => setFormData({...formData, name: text})}
            placeholder="Enter your full name"
            placeholderTextColor="#94a3b8"
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Age *</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="calendar-outline" size={20} color="#8b5cf6" style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            value={formData.age}
            onChangeText={(text) => setFormData({...formData, age: text})}
            placeholder="Your age"
            placeholderTextColor="#94a3b8"
            keyboardType="numeric"
            maxLength={3}
          />
        </View>
      </View>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Contact Information</Text>
      <Text style={styles.stepSubtitle}>Step 2 of 4</Text>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Email Address *</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="mail-outline" size={20} color="#8b5cf6" style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            value={formData.email}
            onChangeText={(text) => setFormData({...formData, email: text})}
            placeholder="your.email@example.com"
            placeholderTextColor="#94a3b8"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Phone Number *</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="call-outline" size={20} color="#8b5cf6" style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            value={formData.phone}
            onChangeText={(text) => setFormData({...formData, phone: text})}
            placeholder="+91 98765 43210"
            placeholderTextColor="#94a3b8"
            keyboardType="phone-pad"
          />
        </View>
      </View>
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Skills & Availability</Text>
      <Text style={styles.stepSubtitle}>Step 3 of 4</Text>

      <Text style={styles.sectionLabel}>Select your skills (optional)</Text>
      <View style={styles.skillsGrid}>
        {skillsList.map((skill) => (
          <TouchableOpacity
            key={skill.id}
            style={[
              styles.skillCard,
              selectedSkills.includes(skill.id) && styles.skillCardSelected,
            ]}
            onPress={() => toggleSkill(skill.id)}
          >
            <Ionicons 
              name={skill.icon} 
              size={24} 
              color={selectedSkills.includes(skill.id) ? "#8b5cf6" : "#64748b"} 
            />
            <Text style={[
              styles.skillText,
              selectedSkills.includes(skill.id) && styles.skillTextSelected,
            ]}>
              {skill.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.sectionLabel}>Availability</Text>
      <View style={styles.availabilityOptions}>
        {[
          { id: "full-time", label: "Full Time", desc: "Ready anytime", icon: "time" },
          { id: "part-time", label: "Part Time", desc: "Weekends only", icon: "calendar" },
          { id: "on-call", label: "On Call", desc: "Emergency only", icon: "alert-circle" },
        ].map((option) => (
          <TouchableOpacity
            key={option.id}
            style={[
              styles.availabilityCard,
              formData.availability === option.id && styles.availabilityCardSelected,
            ]}
            onPress={() => setFormData({...formData, availability: option.id})}
          >
            <Ionicons 
              name={option.icon} 
              size={24} 
              color={formData.availability === option.id ? "#8b5cf6" : "#64748b"} 
            />
            <View style={styles.availabilityTextContainer}>
              <Text style={[
                styles.availabilityLabel,
                formData.availability === option.id && styles.availabilityLabelSelected,
              ]}>
                {option.label}
              </Text>
              <Text style={styles.availabilityDesc}>{option.desc}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderStep4 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Profile Photo</Text>
      <Text style={styles.stepSubtitle}>Step 4 of 4</Text>

      <TouchableOpacity style={styles.uploadContainer} onPress={handleImagePick}>
        {selectedImage ? (
          <Image source={{ uri: selectedImage.uri }} style={styles.uploadPreview} />
        ) : (
          <>
            <View style={styles.uploadPlaceholder}>
              <Ionicons name="camera" size={50} color="#8b5cf6" />
            </View>
            <Text style={styles.uploadText}>Tap to upload photo</Text>
          </>
        )}
      </TouchableOpacity>

      <Text style={styles.uploadHint}>
        Optional — helps your team recognize you in the field
      </Text>

      <View style={styles.summaryCard}>
        <Ionicons name="checkmark-circle" size={32} color="#22c55e" />
        <View style={styles.summaryText}>
          <Text style={styles.summaryTitle}>Ready to make an impact</Text>
          <Text style={styles.summarySubtitle}>
            You're just one click away from joining our hero network
          </Text>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#8b5cf6" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Become a Volunteer</Text>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        {[1, 2, 3, 4].map((step) => (
          <React.Fragment key={step}>
            <View style={[
              styles.progressStep,
              currentStep >= step && styles.progressStepActive,
            ]}>
              <Text style={[
                styles.progressStepText,
                currentStep >= step && styles.progressStepTextActive,
              ]}>
                {step}
              </Text>
            </View>
            {step < 4 && (
              <View style={[
                styles.progressLine,
                currentStep > step && styles.progressLineActive,
              ]} />
            )}
          </React.Fragment>
        ))}
      </View>

      <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
      >
        {currentStep === 1 && renderStep1()}
        {currentStep === 2 && renderStep2()}
        {currentStep === 3 && renderStep3()}
        {currentStep === 4 && renderStep4()}

        <View style={styles.navigationButtons}>
          {currentStep > 1 && (
            <TouchableOpacity
              style={[styles.navButton, styles.prevButton]}
              onPress={prevStep}
              disabled={loading}
            >
              <Ionicons name="arrow-back" size={20} color="#64748b" />
              <Text style={styles.prevButtonText}>Previous</Text>
            </TouchableOpacity>
          )}

          {currentStep < 4 ? (
            <TouchableOpacity
              style={[
                styles.navButton,
                styles.nextButton,
                currentStep === 1 && { flex: 1 },
              ]}
              onPress={nextStep}
              disabled={loading}
            >
              <Text style={styles.nextButtonText}>Next</Text>
              <Ionicons name="arrow-forward" size={20} color="#fff" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.navButton, styles.submitButton]}
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="heart" size={20} color="#fff" />
                  <Text style={styles.submitButtonText}>Complete Registration</Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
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
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#0f172a",
  },
  progressContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    backgroundColor: "#fff",
  },
  progressStep: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#e2e8f0",
    justifyContent: "center",
    alignItems: "center",
  },
  progressStepActive: {
    backgroundColor: "#8b5cf6",
  },
  progressStepText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#64748b",
  },
  progressStepTextActive: {
    color: "#fff",
  },
  progressLine: {
    flex: 1,
    height: 2,
    backgroundColor: "#e2e8f0",
    marginHorizontal: 4,
  },
  progressLineActive: {
    backgroundColor: "#8b5cf6",
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  stepContainer: {
    marginBottom: 30,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#0f172a",
    marginBottom: 4,
  },
  stepSubtitle: {
    fontSize: 14,
    color: "#64748b",
    marginBottom: 24,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#334155",
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 16,
    color: "#0f172a",
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0f172a",
    marginTop: 16,
    marginBottom: 12,
  },
  skillsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 16,
  },
  skillCard: {
    width: "31%",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
  },
  skillCardSelected: {
    borderColor: "#8b5cf6",
    backgroundColor: "#f5f3ff",
  },
  skillText: {
    fontSize: 12,
    color: "#64748b",
    marginTop: 4,
    textAlign: "center",
  },
  skillTextSelected: {
    color: "#8b5cf6",
    fontWeight: "600",
  },
  availabilityOptions: {
    gap: 10,
    marginBottom: 16,
  },
  availabilityCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  availabilityCardSelected: {
    borderColor: "#8b5cf6",
    backgroundColor: "#f5f3ff",
  },
  availabilityTextContainer: {
    flex: 1,
  },
  availabilityLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0f172a",
    marginBottom: 2,
  },
  availabilityLabelSelected: {
    color: "#8b5cf6",
  },
  availabilityDesc: {
    fontSize: 13,
    color: "#64748b",
  },
  uploadContainer: {
    alignItems: "center",
    marginVertical: 20,
  },
  uploadPreview: {
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 3,
    borderColor: "#8b5cf6",
  },
  uploadPlaceholder: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "#f1f5f9",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#e2e8f0",
    borderStyle: "dashed",
  },
  uploadText: {
    marginTop: 12,
    fontSize: 16,
    color: "#8b5cf6",
    fontWeight: "500",
  },
  uploadHint: {
    textAlign: "center",
    color: "#94a3b8",
    fontSize: 14,
    marginBottom: 24,
  },
  summaryCard: {
    flexDirection: "row",
    backgroundColor: "#f0fdf4",
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    gap: 16,
    borderWidth: 1,
    borderColor: "#bbf7d0",
  },
  summaryText: {
    flex: 1,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#166534",
    marginBottom: 4,
  },
  summarySubtitle: {
    fontSize: 14,
    color: "#16a34a",
  },
  navigationButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 30,
  },
  navButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  prevButton: {
    backgroundColor: "#f1f5f9",
  },
  nextButton: {
    backgroundColor: "#8b5cf6",
  },
  submitButton: {
    flex: 1,
    backgroundColor: "#22c55e",
  },
  prevButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#64748b",
  },
  nextButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },
});