import React, { useEffect, useRef, useState, useMemo } from "react";
import {
  View,
  Text,
  ActivityIndicator,
  Alert,
  FlatList,
  TouchableOpacity,
  Linking,
  StyleSheet,
  Dimensions,
} from "react-native";
import MapView, { Marker } from "react-native-maps";
import * as Location from "expo-location";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const MAP_HEIGHT = SCREEN_HEIGHT * 0.5; // 50% of screen height

const MAX_VISIBLE = 10;

export default function NearbyHelpScreen() {
  const mapRef = useRef(null);

  const [region, setRegion] = useState(null);
  const [allPlaces, setAllPlaces] = useState([]);
  const [visiblePlaces, setVisiblePlaces] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  // ────────────────────────────────────────────────
  // DISTANCE (Haversine)
  // ────────────────────────────────────────────────
  const getDistance = (lat1, lon1, lat2, lon2) => {
    const toRad = (v) => (v * Math.PI) / 180;
    const R = 6371;

    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);

    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;

    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  // ────────────────────────────────────────────────
  // GET USER LOCATION
  // ────────────────────────────────────────────────
  useEffect(() => {
    getLocation();
  }, []);

  const getLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        Alert.alert("Permission denied", "Location permission is required.");
        return;
      }

      const loc = await Location.getCurrentPositionAsync({});

      const { latitude, longitude } = loc.coords;

      setRegion({
        latitude,
        longitude,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      });

      fetchPlaces(latitude, longitude);
    } catch (error) {
      Alert.alert("Error", "Failed to get location.");
      console.error(error);
    }
  };

  // ────────────────────────────────────────────────
  // FETCH NEARBY SERVICES (Overpass API)
  // ────────────────────────────────────────────────
  const fetchPlaces = async (lat, lon) => {
  try {
    setLoading(true);

    const query = `
      [out:json][timeout:15];
      (
        node[amenity=hospital](around:1500,${lat},${lon});
        node[amenity=police](around:1500,${lat},${lon});
        node[amenity=fire_station](around:1500,${lat},${lon});
      );
      out center;
    `;

    const res = await fetch("https://overpass.kumi.systems/api/interpreter", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `data=${encodeURIComponent(query)}`,
    });

    if (!res.ok) {
      throw new Error(`Overpass API returned ${res.status}`);
    }

    const json = await res.json();

    const formatted = json?.elements
      ?.filter((p) => p.lat && p.lon)
      ?.map((p, i) => ({
        id: `${p.id}-${i}`,
        lat: p.lat,
        lon: p.lon,
        name: p.tags?.name || "Unnamed",
        type: p.tags?.amenity || "unknown",
        distance: getDistance(lat, lon, p.lat, p.lon),
      })) || [];

    formatted.sort((a, b) => a.distance - b.distance);

    setAllPlaces(formatted);
    setVisiblePlaces(formatted.slice(0, MAX_VISIBLE));
  } catch (error) {
    console.error("Fetch places error:", error.message);
    Alert.alert(
      "Error",
      "Could not load nearby hospitals/police/fire stations.\n\nPossible reasons:\n• Overpass server busy (try again in 1–2 min)\n• Rate limit (wait a bit)\n• No services in 1.5 km radius"
    );
  } finally {
    setLoading(false);
  }
};

  // ────────────────────────────────────────────────
  // AUTO FIT MAP TO VISIBLE (filtered) ITEMS
  // ────────────────────────────────────────────────
  useEffect(() => {
    if (!mapRef.current || visiblePlaces.length === 0) return;

    const coords = visiblePlaces.map((p) => ({
      latitude: p.lat,
      longitude: p.lon,
    }));

    mapRef.current.fitToCoordinates(coords, {
      edgePadding: { top: 80, right: 60, bottom: 120, left: 60 },
      animated: true,
    });
  }, [visiblePlaces]);

  // ────────────────────────────────────────────────
  // FILTER LOGIC (affects list only)
  // ────────────────────────────────────────────────
  const applyFilter = (key) => {
    setFilter(key);

    let filtered = allPlaces;

    if (key !== "all") {
      filtered = allPlaces.filter((p) => p.type === key);
    }

    filtered.sort((a, b) => a.distance - b.distance);
    setVisiblePlaces(filtered.slice(0, MAX_VISIBLE));
  };

  // ────────────────────────────────────────────────
  // PIN COLOR BY TYPE
  // ────────────────────────────────────────────────
  const getPinColor = (type) => {
    switch (type) {
      case "hospital":
        return "#dc2626"; // red
      case "police":
        return "#2563eb"; // blue
      case "fire_station":
        return "#d97706"; // amber/orange
      default:
        return "#6b7280"; // gray
    }
  };

  // ────────────────────────────────────────────────
  // MARKERS — ALWAYS SHOW ALL PLACES
  // ────────────────────────────────────────────────
  const markers = useMemo(() => {
    return allPlaces.map((p) => (
      <Marker
        key={p.id}
        coordinate={{ latitude: p.lat, longitude: p.lon }}
        title={p.name}
        description={`${p.distance.toFixed(1)} km • ${p.type.replace("_", " ")}`}
        pinColor={getPinColor(p.type)}
      />
    ));
  }, [allPlaces]);

  // ────────────────────────────────────────────────
  // CENTER ON SPECIFIC LOCATION
  // ────────────────────────────────────────────────
  const locateOnMap = (lat, lon) => {
    mapRef.current?.animateToRegion({
      latitude: lat,
      longitude: lon,
      latitudeDelta: 0.015,
      longitudeDelta: 0.015,
    });
  };

  // ────────────────────────────────────────────────
  // OPEN NAVIGATION
  // ────────────────────────────────────────────────
  const navigate = (lat, lon) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;
    Linking.openURL(url).catch(() => {
      Alert.alert("Error", "Cannot open navigation.");
    });
  };

  // ────────────────────────────────────────────────
  // LOADING STATE
  // ────────────────────────────────────────────────
  if (!region || loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  // ────────────────────────────────────────────────
  // MAIN UI — Top half map, bottom half list + filters
  // ────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      {/* Map - top half */}
      <View style={styles.mapContainer}>
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={region}
          showsUserLocation={true}
          showsMyLocationButton={true}
          showsCompass={true}
        >
          {markers}
        </MapView>
      </View>

      {/* Bottom half - controls + list */}
      <View style={styles.bottomContainer}>
        {/* Count & Filters */}
        <View style={styles.headerControls}>
          <View style={styles.countBar}>
            <Text style={styles.countText}>
              Found: {allPlaces.length} • Showing: {visiblePlaces.length}
            </Text>
          </View>

          <View style={styles.filters}>
            {["all", "hospital", "police", "fire_station"].map((key) => (
              <TouchableOpacity
                key={key}
                style={[
                  styles.filterBtn,
                  filter === key && styles.filterActive,
                ]}
                onPress={() => applyFilter(key)}
              >
                <Text
                  style={[
                    styles.filterText,
                    filter === key && { color: "#fff" },
                  ]}
                >
                  {key === "all" ? "All" : key.charAt(0).toUpperCase() + key.slice(1).replace("_", " ")}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* List */}
        <FlatList
          data={visiblePlaces}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.title}>{item.name}</Text>
              <Text style={styles.distance}>
                {item.distance.toFixed(1)} km • {item.type.replace("_", " ")}
              </Text>

              <View style={styles.buttonRow}>
                <TouchableOpacity
                  style={styles.locateBtn}
                  onPress={() => locateOnMap(item.lat, item.lon)}
                >
                  <Text style={styles.btnText}>Locate</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.navigateBtn}
                  onPress={() => navigate(item.lat, item.lon)}
                >
                  <Text style={styles.btnText}>Navigate</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No results found</Text>
          }
          contentContainerStyle={styles.listContent}
        />
      </View>
    </View>
  );
}

// ────────────────────────────────────────────────
// STYLES
// ────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f3f4f6",
  },
  mapContainer: {
    height: MAP_HEIGHT,
    width: "100%",
  },
  map: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f9fafb",
  },
  bottomContainer: {
    flex: 1,
    backgroundColor: "#f3f4f6",
  },
  headerControls: {
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  countBar: {
    backgroundColor: "#f1f5f9",
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: "center",
    borderRadius: 8,
    marginBottom: 10,
  },
  countText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1f2937",
  },
  filters: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  filterBtn: {
    flex: 1,
    paddingVertical: 10,
    marginHorizontal: 4,
    borderRadius: 20,
    backgroundColor: "#e5e7eb",
    alignItems: "center",
  },
  filterActive: {
    backgroundColor: "#3b82f6",
  },
  filterText: {
    fontWeight: "600",
    color: "#1f2937",
    fontSize: 13,
  },
  card: {
    backgroundColor: "#ffffff",
    marginHorizontal: 12,
    marginVertical: 6,
    padding: 16,
    borderRadius: 12,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  title: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 4,
  },
  distance: {
    fontSize: 14,
    color: "#6b7280",
    marginBottom: 12,
  },
  buttonRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  locateBtn: {
    backgroundColor: "#3b82f6",
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    flex: 1,
    marginRight: 8,
    alignItems: "center",
  },
  navigateBtn: {
    backgroundColor: "#ef4444",
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    flex: 1,
    marginLeft: 8,
    alignItems: "center",
  },
  btnText: {
    color: "#ffffff",
    fontWeight: "600",
    fontSize: 14,
  },
  emptyText: {
    textAlign: "center",
    color: "#6b7280",
    fontSize: 16,
    padding: 30,
  },
  listContent: {
    paddingBottom: 20,
  },
});