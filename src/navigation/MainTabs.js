import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import HomeScreen from "../../screens/HomeScreen";
import SearchScreen from "../../screens/SearchScreen";
import WishlistScreen from "../../screens/WishlistScreen";
import ProfileScreen from "../../screens/ProfileScreen";
import ManageAccountScreen from "../../screens/ManageAccountScreen";
import AppSettingsScreen from "../../screens/AppSettingsScreen";
import SmartphonesList from "../../screens/SmartphonesList";
import LaptopsList from "../../screens/LaptopsList";
import ChatAssistantScreen from "../../screens/ChatAssistantScreen";
import DeveloperToolsScreen from "../../screens/DeveloperToolsScreen";
import LoginScreen from "../../screens/LoginScreen";
import RegisterScreen from "../../screens/SignInScreen";
import AccessSuccessScreen from "../../screens/AccessSuccessScreen";
import AuthErrorScreen from "../../screens/AuthErrorScreen";
import TabBar from "../../components/TabBar";

const Tabs = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function MainTabBar() {
  return (
    <Tabs.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <TabBar {...props} />}
    >
      <Tabs.Screen name="Home" component={HomeScreen} />
      <Tabs.Screen name="Search" component={SearchScreen} />
      <Tabs.Screen name="Wishlist" component={WishlistScreen} />
      <Tabs.Screen name="Profile" component={ProfileScreen} />
    </Tabs.Navigator>
  );
}

export default function MainTabs() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs" component={MainTabBar} />
      <Stack.Screen name="ManageAccount" component={ManageAccountScreen} />
      <Stack.Screen name="AppSettings" component={AppSettingsScreen} />
      <Stack.Screen name="SmartphonesList" component={SmartphonesList} />
      <Stack.Screen name="LaptopsList" component={LaptopsList} />
      <Stack.Screen
        name="ChatAssistant"
        component={ChatAssistantScreen}
        options={{
          headerShown: false,
          presentation: "transparentModal",
          animation: "fade",
          contentStyle: { backgroundColor: "#FFFFFF" },
        }}
      />
      <Stack.Screen
        name="DevTools"
        component={DeveloperToolsScreen}
        options={{ title: "Developer Tools" }}
      />
      <Stack.Screen
        name="Login"
        component={LoginScreen}
        options={{
          headerShown: true,
          headerTitle: "",
          headerTransparent: true,
          headerStyle: { backgroundColor: "transparent" },
          headerShadowVisible: false,
          headerTintColor: "#0f172a",
        }}
      />
      <Stack.Screen
        name="Register"
        component={RegisterScreen}
        options={{
          headerShown: true,
          headerTitle: "",
          headerTransparent: true,
          headerStyle: { backgroundColor: "transparent" },
          headerShadowVisible: false,
          headerTintColor: "#0f172a",
        }}
      />
      <Stack.Screen
        name="AccessSuccessModal"
        component={AccessSuccessScreen}
        options={{ presentation: "modal", headerShown: false }}
      />
      <Stack.Screen
        name="AuthErrorModal"
        component={AuthErrorScreen}
        options={{ presentation: "modal", headerShown: false }}
      />
    </Stack.Navigator>
  );
}
