import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  SafeAreaView,
  Alert,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";

/* =================================================
   DEFAULT DATA
================================================= */

const defaultData = {
  water: ["Water bottles", "Canned food"],
  health: ["First aid kit", "Medicines"],
  tools: ["Flashlight", "Radio"],
  docs: ["ID copy", "Cash"],
};

/* =================================================
   CATEGORY CONFIG
================================================= */

const categories = [
  { key: "water", title: "Water & Food", icon: "water-outline", color: "#0ea5e9" },
  { key: "health", title: "Health", icon: "medkit-outline", color: "#10b981" },
  { key: "tools", title: "Tools", icon: "construct-outline", color: "#8b5cf6" },
  { key: "docs", title: "Documents", icon: "document-text-outline", color: "#f59e0b" },
];

/* =================================================
   COMPONENT
================================================= */

export default function SafetyKitScreen() {
  const [data, setData] = useState(defaultData);
  const [checked, setChecked] = useState({});

  /* ================= LOAD ================= */

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    try {
      const saved = await AsyncStorage.getItem("kit");
      const savedChecked = await AsyncStorage.getItem("checked");

      setData(saved ? JSON.parse(saved) : defaultData);
      setChecked(savedChecked ? JSON.parse(savedChecked) : {});
    } catch {
      setData(defaultData);
      setChecked({});
    }
  };

  const save = async (newData, newChecked) => {
    await AsyncStorage.setItem("kit", JSON.stringify(newData));
    await AsyncStorage.setItem("checked", JSON.stringify(newChecked));
  };

  /* =================================================
     CRUD
  ================================================= */

  const toggle = (key) => {
    const newChecked = { ...checked, [key]: !checked[key] };
    setChecked(newChecked);
    save(data, newChecked);
  };

  const addItem = (cat) => {
    const newData = {
      ...data,
      [cat]: [...(data[cat] || []), "New Item"],
    };
    setData(newData);
    save(newData, checked);
  };

  const updateItem = (cat, index, value) => {
    const newData = { ...data };
    newData[cat][index] = value;
    setData(newData);
    save(newData, checked);
  };

  const deleteItem = (cat, index) => {
    const newData = { ...data };
    newData[cat].splice(index, 1);
    setData(newData);
    save(newData, checked);
  };

  /* =================================================
     NEW FEATURES
  ================================================= */

  // ✅ Clear checked (untick only)
  const clearChecked = () => {
    setChecked({});
    save(data, {});
  };

  // ✅ Delete all (reset to default only)
  const resetAll = () => {
    Alert.alert(
      "Reset Safety Kit",
      "This will delete all custom items and restore default kit.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset",
          style: "destructive",
          onPress: () => {
            setData(defaultData);
            setChecked({});
            save(defaultData, {});
          },
        },
      ]
    );
  };

  /* =================================================
     PROGRESS
  ================================================= */

  const total = Object.values(data).flat().length;
  const done = Object.values(checked).filter(Boolean).length;
  const percent = total ? Math.round((done / total) * 100) : 0;

  /* =================================================
     CATEGORY UI
  ================================================= */

  const renderCategory = (cat, title, color, icon) => (
    <View style={[styles.card, { borderTopColor: color }]}>
      <View style={styles.headerRow}>
        <Ionicons name={icon} size={20} color={color} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>

      {(data[cat] || []).map((item, index) => {
        const key = `${cat}_${index}`;

        return (
          <View key={key} style={styles.row}>
            <TouchableOpacity onPress={() => toggle(key)}>
              <Ionicons
                name={checked[key] ? "checkbox-outline" : "square-outline"}
                size={22}
                color={checked[key] ? "#10b981" : "#999"}
              />
            </TouchableOpacity>

            <TextInput
              value={item}
              onChangeText={(t) => updateItem(cat, index, t)}
              style={[styles.input, checked[key] && styles.checkedText]}
            />

            <TouchableOpacity onPress={() => deleteItem(cat, index)}>
              <Ionicons name="trash-outline" size={20} color="#ef4444" />
            </TouchableOpacity>
          </View>
        );
      })}

      <TouchableOpacity
        style={[styles.addBtn, { backgroundColor: color }]}
        onPress={() => addItem(cat)}
      >
        <Ionicons name="add" size={18} color="#fff" />
        <Text style={styles.addText}>Add Item</Text>
      </TouchableOpacity>
    </View>
  );

  /* =================================================
     MAIN UI
  ================================================= */

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f6f7fb" }}>

      {/* ================= TOP BAR ================= */}
      <View style={styles.topBar}>
        <Ionicons name="shield-checkmark-outline" size={22} color="#3b82f6" />
        <Text style={styles.topTitle}>Safety Kit</Text>
      </View>

      <FlatList
        contentContainerStyle={{ paddingBottom: 40 }}

        ListHeaderComponent={
          <>
            {/* Progress */}
            <View style={styles.progressBox}>
              <Text style={styles.progressTitle}>Preparedness Progress</Text>

              <View style={styles.bar}>
                <View style={[styles.fill, { width: `${percent}%` }]} />
              </View>

              <Text style={styles.stats}>
                {done}/{total} items completed ({percent}%)
              </Text>

              {/* Action buttons */}
              <View style={styles.actions}>
                <TouchableOpacity
                  style={styles.clearBtn}
                  onPress={clearChecked}
                >
                  <Ionicons name="refresh-outline" size={16} color="#fff" />
                  <Text style={styles.actionText}>Clear Checked</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.deleteAllBtn}
                  onPress={resetAll}
                >
                  <Ionicons name="trash-outline" size={16} color="#fff" />
                  <Text style={styles.actionText}>Delete All</Text>
                </TouchableOpacity>
              </View>
            </View>
          </>
        }

        data={categories}
        keyExtractor={(i) => i.key}
        renderItem={({ item }) =>
          renderCategory(item.key, item.title, item.color, item.icon)
        }
      />
    </SafeAreaView>
  );
}

/* =================================================
   STYLES
================================================= */

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    backgroundColor: "#fff",
    elevation: 4,
  },

  topTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginLeft: 8,
  },

  progressBox: {
    backgroundColor: "#fff",
    padding: 20,
    margin: 12,
    borderRadius: 14,
    elevation: 3,
  },

  progressTitle: {
    fontWeight: "bold",
    fontSize: 16,
  },

  bar: {
    height: 8,
    backgroundColor: "#eee",
    borderRadius: 6,
    marginTop: 10,
    overflow: "hidden",
  },

  fill: {
    height: 8,
    backgroundColor: "#3b82f6",
  },

  stats: {
    marginTop: 6,
    color: "#666",
  },

  actions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 14,
  },

  clearBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#64748b",
    padding: 10,
    borderRadius: 8,
  },

  deleteAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ef4444",
    padding: 10,
    borderRadius: 8,
  },

  actionText: {
    color: "#fff",
    marginLeft: 6,
    fontWeight: "bold",
  },

  card: {
    backgroundColor: "#fff",
    marginHorizontal: 12,
    marginBottom: 14,
    padding: 14,
    borderRadius: 14,
    borderTopWidth: 4,
    elevation: 3,
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },

  sectionTitle: {
    fontWeight: "bold",
    fontSize: 16,
    marginLeft: 8,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },

  input: {
    flex: 1,
    marginHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#ddd",
  },

  checkedText: {
    textDecorationLine: "line-through",
    color: "#999",
  },

  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 10,
    borderRadius: 8,
    marginTop: 6,
  },

  addText: {
    color: "#fff",
    fontWeight: "bold",
    marginLeft: 6,
  },
});
