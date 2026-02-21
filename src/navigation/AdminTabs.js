import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import Ionicons from "@expo/vector-icons/Ionicons";

import AdminDashboard from "../screens/AdminDashboard";
import SendAlert from "../screens/SendAlertScreen";
import Users from "../screens/UsersScreen";
import AlertsHistory from "../screens/AlertsScreen";

const Tab = createBottomTabNavigator();

export default function AdminTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: "#dc3545",

        tabBarIcon: ({ color, size }) => {
          let icon;

          if (route.name === "Dashboard") icon = "grid";
          else if (route.name === "Send Alert") icon = "warning";
          else if (route.name === "Users") icon = "people";
          else if (route.name === "History") icon = "time";

          return <Ionicons name={icon} size={size} color={color} />;
        }
      })}
    >
      <Tab.Screen name="Dashboard" component={AdminDashboard} />
      <Tab.Screen name="Send Alert" component={SendAlert} />
      <Tab.Screen name="Users" component={Users} />
      <Tab.Screen name="History" component={AlertsHistory} />
    </Tab.Navigator>
  );
}
