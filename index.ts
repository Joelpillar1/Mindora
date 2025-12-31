//DO NOT REMOVE THIS CODE
console.log("[index] Project ID is: ", process.env.EXPO_PUBLIC_VIBECODE_PROJECT_ID);

// Suppress NativeWind CSS interop navigation context errors
// This MUST be before importing global.css (which loads NativeWind)
const originalConsoleError = console.error;
const originalConsoleLog = console.log;

const shouldSuppressNavigationError = (args: unknown[]): boolean => {
  for (const arg of args) {
    if (arg instanceof Error && arg.message?.includes("Couldn't find a navigation context")) {
      return true;
    }
    const str = String(arg || "");
    if (str.includes("Couldn't find a navigation context")) {
      return true;
    }
  }
  return false;
};

console.error = (...args: unknown[]) => {
  if (shouldSuppressNavigationError(args)) {
    return; // Suppress this specific error from NativeWind CSS interop
  }
  originalConsoleError.apply(console, args);
};

console.log = (...args: unknown[]) => {
  if (shouldSuppressNavigationError(args)) {
    return; // Suppress this specific log from NativeWind CSS interop
  }
  originalConsoleLog.apply(console, args);
};

import "./global.css";
import "react-native-get-random-values";
import { LogBox } from "react-native";
LogBox.ignoreLogs(["Expo AV has been deprecated", "Disconnected from Metro", "Couldn't find a navigation context"]);

import { registerRootComponent } from "expo";

import App from "./App";

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
