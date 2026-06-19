import { useNavigation, useRoute } from "@react-navigation/native";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "../../constants/theme";
import { useAuth } from "../../context/AuthContext";
import {
  activateReservation,
  cancelReservation,
  createBikeReservation,
  expireReservation,
  getReservationById,
} from "../../database/reservationService";

export default function ReserveScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { user } = useAuth();
  const bike = route.params?.bike;
  const station = route.params?.station;
  const [reservation, setReservation] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function prepareReservation() {
      try {
        if (!user || !bike || !station) {
          Alert.alert("Error", "Datos de reserva incompletos.");
          closeReserve();
          return;
        }

        const current = await getReservationById(
          route.params?.reservationId || 0,
        );
        if (current) {
          setReservation(current);
          return;
        }

        const newReservation = await createBikeReservation(user.id, bike.id);
        if (!newReservation) {
          Alert.alert("Error", "No se pudo crear la reserva.");
          closeReserve();
          return;
        }

        setReservation(newReservation);
      } catch (error) {
        Alert.alert("Error", error.message || "No se pudo crear la reserva.");
        closeReserve();
      } finally {
        setLoading(false);
      }
    }

    prepareReservation();
  }, [bike, navigation, route.params, station, user, closeReserve]);

  useEffect(() => {
    if (!reservation) {
      return undefined;
    }

    const updateTimer = () => {
      const now = Date.now();
      const expiration = new Date(reservation.fecha_expiracion).getTime();
      const remaining = Math.max(0, Math.round((expiration - now) / 1000));
      setSecondsLeft(remaining);
      if (remaining === 0) {
        expireReservation(reservation.id)
          .then(() => {
            Alert.alert(
              "Reserva expirada",
              "Tu reserva expiró después de 15 minutos.",
            );
            closeReserve();
          })
          .catch((err) => console.error(err));
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [reservation, closeReserve]);

  const closeReserve = useCallback(() => {
    navigation.reset({
      index: 0,
      routes: [{ name: "MainTabs", params: { screen: "Home" } }],
    });
  }, [navigation]);

  const handleCancel = async () => {
    setLoading(true);
    try {
      await cancelReservation(reservation.id);
      Alert.alert("Reserva cancelada", "Tu reserva ha sido cancelada.");
      closeReserve();
    } catch (_error) {
      Alert.alert("Error", "No se pudo cancelar la reserva.");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    closeReserve();
  };

  const handleStartRide = async () => {
    setLoading(true);
    try {
      const activeReservation = await activateReservation(reservation.id);
      if (!activeReservation) {
        Alert.alert("Error", "No se pudo iniciar el viaje.");
        return;
      }
      navigation.navigate("ActiveRide", {
        reservationId: activeReservation.id,
      });
    } catch (err) {
      Alert.alert("Error", err.message || "Error al iniciar el viaje.");
    } finally {
      setLoading(false);
    }
  };

  if (loading || !reservation) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.closeAction}
        onPress={handleClose}
        disabled={loading}
      >
        <Ionicons name="close" size={24} color={Colors.muted} />
      </TouchableOpacity>
      <Text style={styles.title}>Reserva de bicicleta</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Modelo</Text>
        <Text style={styles.value}>{bike.modelo}</Text>
        <Text style={styles.label}>Número de serie</Text>
        <Text style={styles.value}>{bike.numero_serie}</Text>
        <Text style={styles.label}>Batería</Text>
        <Text style={styles.value}>{bike.nivel_bateria}%</Text>
        <Text style={styles.label}>Estación</Text>
        <Text style={styles.value}>{station.nombre}</Text>
        <Text style={styles.timerLabel}>Reclama en</Text>
        <Text style={styles.timerValue}>
          {" "}
          {minutes}:{seconds.toString().padStart(2, "0")}
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.primaryButton, styles.startButton]}
        onPress={handleStartRide}
        disabled={loading}
      >
        <Text style={styles.primaryButtonText}>Iniciar viaje</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.primaryButton, styles.cancelButton]}
        onPress={handleCancel}
        disabled={loading}
      >
        <Text style={styles.cancelButtonText}>Cancelar reserva</Text>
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
  closeAction: {
    position: "absolute",
    top: 18,
    right: 18,
    padding: 8,
    zIndex: 10,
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
  timerLabel: {
    color: Colors.muted,
    marginTop: 16,
    fontWeight: "700",
  },
  timerValue: {
    color: Colors.accent,
    fontSize: 30,
    fontWeight: "800",
    marginTop: 8,
  },
  primaryButton: {
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
    marginBottom: 12,
  },
  startButton: {
    backgroundColor: Colors.primary,
  },
  cancelButton: {
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: Colors.danger,
  },
  primaryButtonText: {
    color: "#FFF",
    fontWeight: "700",
  },
  cancelButtonText: {
    color: Colors.danger,
    fontWeight: "700",
  },
});
