import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import PublicTabs from "./PublicTabs";
import AdminTabs from "./AdminTabs";

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>

        {/* Public side */}
        <Stack.Screen name="PublicTabs" component={PublicTabs} />

        {/* After admin login */}
        <Stack.Screen name="AdminTabs" component={AdminTabs} />

      </Stack.Navigator>
    </NavigationContainer>
  );
}
