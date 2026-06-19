import { StyleSheet, Text, View } from "react-native";
import { Colors } from "../constants/theme";

export default function TripSummaryCard({ trip }) {
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.date}>
          {new Date(trip.hora_fin).toLocaleDateString("es-CO")}
        </Text>
        <Text style={styles.cost}>${Math.round(trip.costo_total)}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.detail}>Duración: {trip.duracion_minutos} min</Text>
        <Text style={styles.detail}>
          Km: {Number(trip.distancia_km).toFixed(2)}
        </Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.detail}>
          CO₂: {Math.round(trip.co2_ahorrado_g)} g
        </Text>
        <Text style={styles.detail}>Puntos: {trip.puntos_ganados}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 18,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  date: {
    color: Colors.text,
    fontWeight: "700",
  },
  cost: {
    color: Colors.accent,
    fontWeight: "700",
  },
  detail: {
    color: Colors.muted,
  },
});
