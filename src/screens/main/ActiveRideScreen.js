import { useNavigation, useRoute } from "@react-navigation/native";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Colors } from "../../constants/theme";
import { useAuth } from "../../context/AuthContext";
import { getBikeById, updateBikeState } from "../../database/bikeService";
import { getReservationById } from "../../database/reservationService";
import { completeRide } from "../../database/tripService";
import { addUserPoints, updateUserBalance } from "../../database/userService";

export default function ActiveRideScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { user, refreshUser } = useAuth();
  const [reservation, setReservation] = useState(null);
  const [bike, setBike] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadRide() {
      try {
        if (!user) {
          navigation.navigate("MainTabs", { screen: "Home" });
          return;
        }

        const reservationId = route.params?.reservationId;
        const activeReservation = await getReservationById(reservationId);

        if (!activeReservation || activeReservation.estado !== "activa") {
          Alert.alert(
            "No hay viaje activo",
            "Inicia una reserva para comenzar.",
          );
          navigation.navigate("MainTabs", { screen: "Home" });
          return;
        }

        const bikeData = await getBikeById(activeReservation.bicicleta_id);
        setReservation(activeReservation);
        setBike(bikeData);
      } catch (error) {
        console.error(error);
        Alert.alert("Error", "No se pudo cargar el viaje activo.");
        navigation.navigate("MainTabs", { screen: "Home" });
      } finally {
        setLoading(false);
      }
    }

    loadRide();
  }, [navigation, route.params, user]);

  useEffect(() => {
    if (!reservation) {
      return undefined;
    }

    const interval = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [reservation]);

  const handleFinishRide = async () => {
    if (!reservation || !bike || !user) {
      return;
    }

    setLoading(true);
    try {
      const duracionMinutos = Math.max(2, Math.ceil(seconds / 60));
      const distanciaKm = Number(((seconds / 60) * 0.2).toFixed(2));
      const costoTotal = duracionMinutos * 500;
      const co2AhorradoG = Number((distanciaKm * 105).toFixed(0));
      const puntosGanados = Math.round(distanciaKm * 10);

      await completeRide({
        reservationId: reservation.id,
        userId: user.id,
        distanciaKm,
        duracionMinutos,
        costoTotal,
        co2AhorradoG,
        puntosGanados,
      });
      await updateBikeState(bike.id, "disponible");
      await updateUserBalance(user.id, -costoTotal);
      await addUserPoints(user.id, puntosGanados);
      await refreshUser();

      Alert.alert("Viaje finalizado", `Costo total: $${costoTotal}`);
      navigation.navigate("MainTabs", { screen: "Home" });
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "No se pudo finalizar el viaje.");
    } finally {
      setLoading(false);
    }
  };

  if (loading || !reservation || !bike) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  const distanciaKm = Number(((seconds / 60) * 0.2).toFixed(2));
  const co2 = Number((distanciaKm * 105).toFixed(0));
  const duracionMinutos = Math.max(2, Math.ceil(seconds / 60));

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Viaje en curso</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Bicicleta</Text>
        <Text style={styles.value}>{bike.modelo}</Text>
        <Text style={styles.label}>Número de serie</Text>
        <Text style={styles.value}>{bike.numero_serie}</Text>
        <Text style={styles.label}>Duración</Text>
        <Text style={styles.value}>{duracionMinutos} minutos</Text>
        <Text style={styles.label}>Distancia estimada</Text>
        <Text style={styles.value}>{distanciaKm.toFixed(2)} km</Text>
        <Text style={styles.label}>CO₂ ahorrado</Text>
        <Text style={styles.value}>{co2} g</Text>
      </View>

      <TouchableOpacity
        style={styles.finishButton}
        onPress={handleFinishRide}
        disabled={loading}
      >
        <Text style={styles.finishButtonText}>Finalizar viaje</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.background,
  },
  title: {
    color: Colors.primary,
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 18,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 4,
  },
  label: {
    color: Colors.muted,
    marginTop: 16,
    fontWeight: "600",
  },
  value: {
    color: Colors.text,
    fontSize: 16,
    marginTop: 6,
  },
  finishButton: {
    backgroundColor: Colors.accent,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
  },
  finishButtonText: {
    color: "#FFF",
    fontWeight: "700",
  },
});
