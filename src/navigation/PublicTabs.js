import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import Ionicons from "@expo/vector-icons/Ionicons";

import NearbyHelp from "../screens/NearbyHelpScreen";
import SafetyKit from "../screens/SafetyKitScreen";
import PublicAlerts from "../screens/AlertsScreen";
import Register from "../screens/RegisterScreen";
import Login from "../screens/LoginScreen";
import Volunter from "../screens/VolunteersScreen";
import MissingPersonsScreen from "../screens/MissingPersonsScreen";
// import VolunteerEnroll from "../screens/VolunteerEnrollScreen";

const Tab = createBottomTabNavigator();

export default function PublicTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: "#ef4444",

        tabBarIcon: ({ color, size }) => {
          let icon;

          if (route.name === "Nearby") icon = "location";
          else if (route.name === "Kit") icon = "checkbox";
          else if (route.name === "Alerts") icon = "warning";
          else if (route.name === "Register") icon = "person-add";
          else if (route.name === "Login") icon = "log-in";
          else if (route.name === "Volunteer") icon = "person-outline";
          else if (route.name === "Missing") icon = "search";
          // else if (route.name === "VolunteerEnroll") icon = "person-add-outline";

          return <Ionicons name={icon} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Nearby" component={NearbyHelp} />
      <Tab.Screen name="Kit" component={SafetyKit} />
      <Tab.Screen name="Alerts" component={PublicAlerts} />
      <Tab.Screen name="Register" component={Register} />
      <Tab.Screen name="Volunteer" component={Volunter} />
      <Tab.Screen name="Missing" component={MissingPersonsScreen} />
      <Tab.Screen name="Login" component={Login} />
      {/* <Tab.Screen name="VolunteerEnroll" component={VolunteerEnroll} /> */}
    </Tab.Navigator>
  );
}
