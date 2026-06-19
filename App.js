import { NavigationContainer } from "@react-navigation/native";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { AuthProvider } from "./src/context/AuthContext";
import {
  cleanExpiredReservations,
  initDatabase,
} from "./src/database/database";
import AppNavigator from "./src/navigation/AppNavigator";

export default function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function boot() {
      try {
        await initDatabase();
        await cleanExpiredReservations();
      } catch (error) {
        console.error("Database initialization failed", error);
      } finally {
        setReady(true);
      }
    }

    boot();
  }, []);

  if (!ready) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007A7A" />
      </View>
    );
  }

  return (
    <AuthProvider>
      <NavigationContainer>
        <AppNavigator />
      </NavigationContainer>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
});
