import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ImageBackground,
  Alert
} from "react-native";
import api from "../api/api";

export default function LoginScreen({ navigation }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

const handleLogin = async () => {
  try {
    const params = new URLSearchParams();
    params.append("username", username);
    params.append("password", password);

    const res = await api.post("/admin/login", params, {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      validateStatus: () => true,
    });

    // If login failed, Flask returns login page again (200 but HTML contains "Invalid login")
    if (res.data.includes("Invalid login")) {
      Alert.alert("Invalid credentials");
      return;
    }

    // If redirected to dashboard, HTML will contain dashboard content
    if (res.request?.responseURL?.includes("/admin/dashboard")) {
      navigation.replace("AdminTabs");
      return;
    }

    Alert.alert("Invalid credentials");

  } catch (error) {
    Alert.alert("Server error");
  }
};

  return (
    <ImageBackground
      source={{
        uri: "https://images.pexels.com/photos/6646918/pexels-photo-6646918.jpeg"
      }}
      style={styles.bg}
      blurRadius={3}
    >
      <View style={styles.overlay} />

      <View style={styles.card}>
        <Text style={styles.title}>🛡 Admin Login</Text>

        <TextInput
          placeholder="Username"
          placeholderTextColor="#777"
          style={styles.input}
          onChangeText={setUsername}
        />

        <TextInput
          placeholder="Password"
          placeholderTextColor="#777"
          secureTextEntry
          style={styles.input}
          onChangeText={setPassword}
        />

        <TouchableOpacity style={styles.button} onPress={handleLogin}>
          <Text style={styles.btnText}>Login</Text>
        </TouchableOpacity>

        <Text style={styles.hint}>
          Authorized access only • Safety Bridge
        </Text>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center"
  },

  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(15,23,42,0.75)"
  },

  card: {
    width: "90%",
    backgroundColor: "rgba(255,255,255,0.85)",
    padding: 30,
    borderRadius: 22,
    elevation: 10
  },

  title: {
    fontSize: 26,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 25,
    color: "#ef4444"
  },

  input: {
    backgroundColor: "white",
    borderRadius: 999,
    padding: 14,
    marginBottom: 15
  },

  button: {
    backgroundColor: "#ef4444",
    padding: 15,
    borderRadius: 999,
    alignItems: "center",
    marginTop: 10
  },

  btnText: {
    color: "white",
    fontWeight: "bold"
  },

  hint: {
    textAlign: "center",
    marginTop: 15,
    fontSize: 12,
    color: "#475569"
  }
});
