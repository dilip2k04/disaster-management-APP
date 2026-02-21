import axios from "axios";

// Change this line whenever you switch devices/networks
const LOCAL_IP = "192.168.1.2";   // ← update this to your laptop's current IP

const api = axios.create({
  baseURL: `http://${LOCAL_IP}:5000`,
  withCredentials: true,          // Required for Flask sessions/cookies
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,                 // Prevent infinite hang
});

// Optional: Log every request (great for debugging)
api.interceptors.request.use((config) => {
  console.log("→ API Request:", config.method?.toUpperCase(), config.url);
  console.log("Full URL:", config.baseURL + config.url);
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error("← API Error:", error.message);
    if (error.response) {
      console.error("Status:", error.response.status);
      console.error("Data:", error.response.data);
    } else if (error.request) {
      console.error("No response — network/firewall issue?");
    }
    return Promise.reject(error);
  }
);

export default api;