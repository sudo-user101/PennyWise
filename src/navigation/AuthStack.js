import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import GettingStartedScreen from "../../screens/GettingStartedScreen";
import LoginScreen from "../../screens/LoginScreen";
import RegisterScreen from "../../screens/SignInScreen";
import AccessSuccessScreen from "../../screens/AccessSuccessScreen";
import AuthErrorScreen from "../../screens/AuthErrorScreen";

const Stack = createNativeStackNavigator();

export default function AuthStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="GettingStarted"
        component={GettingStartedScreen}
        options={{ headerShown: false }}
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
