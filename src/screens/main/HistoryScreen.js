import { useIsFocused } from "@react-navigation/native";
import { useEffect, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import TripSummaryCard from "../../components/TripSummaryCard";
import { Colors } from "../../constants/theme";
import { useAuth } from "../../context/AuthContext";
import { getTripsByUser } from "../../database/tripService";
import { getActiveReservationWithBikeByUser } from "../../database/reservationService";

export default function HistoryScreen() {
  const { user } = useAuth();
  const isFocused = useIsFocused();
  const [trips, setTrips] = useState([]);
  const [activeReservation, setActiveReservation] = useState(null);

  useEffect(() => {
    async function loadTrips() {
      if (!user) {
        return;
      }
      const tripData = await getTripsByUser(user.id);
      setTrips(tripData);
      const activeReservationData = await getActiveReservationWithBikeByUser(user.id);
      setActiveReservation(activeReservationData);
    }

    if (isFocused) {
      loadTrips();
    }
  }, [isFocused, user]);

  const totals = trips.reduce(
    (acc, trip) => {
      acc.km += Number(trip.distancia_km) || 0;
      acc.co2 += Number(trip.co2_ahorrado_g) || 0;
      acc.points += Number(trip.puntos_ganados) || 0;
      return acc;
    },
    { km: 0, co2: 0, points: 0 },
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Historial de viajes</Text>
      {activeReservation && (
        <View style={styles.activeReservationCard}>
          <Text style={styles.activeLabel}>Reserva actual</Text>
          <Text style={styles.activeText}>
            Bicicleta: {activeReservation.bike_modelo} ({activeReservation.bike_serie})
          </Text>
          <Text style={styles.activeText}>
            Estado: {activeReservation.estado === "reservada" ? "Reservada" : "En uso"}
          </Text>
        </View>
      )}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>KM</Text>
          <Text style={styles.statValue}>{totals.km.toFixed(2)}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>CO₂</Text>
          <Text style={styles.statValue}>{totals.co2}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Puntos</Text>
          <Text style={styles.statValue}>{totals.points}</Text>
        </View>
      </View>

      <FlatList
        data={trips}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => <TripSummaryCard trip={item} />}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            Aún no tienes viajes registrados.
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: 20,
  },
  title: {
    color: Colors.primary,
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 14,
    marginRight: 10,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
  },
  statLabel: {
    color: Colors.muted,
    marginBottom: 6,
  },
  statValue: {
    color: Colors.text,
    fontSize: 20,
    fontWeight: "700",
  },
  list: {
    paddingBottom: 24,
  },
  activeReservationCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  activeLabel: {
    color: Colors.primary,
    fontWeight: "700",
    marginBottom: 8,
  },
  activeText: {
    color: Colors.text,
    marginBottom: 4,
  },
  emptyText: {
    marginTop: 40,
    color: Colors.muted,
    textAlign: "center",
  },
});
