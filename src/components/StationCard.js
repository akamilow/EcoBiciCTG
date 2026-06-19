import { StyleSheet, Text, View } from "react-native";
import { Colors } from "../constants/theme";

export default function StationCard({ station }) {
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.name}>{station.nombre}</Text>
        <Text
          style={[
            styles.status,
            {
              color:
                station.availableBikes === 0
                  ? Colors.danger
                  : station.hasLowBattery
                    ? Colors.warning
                    : Colors.success,
            },
          ]}
        >
          {station.availableBikes === 0
            ? "No disponible"
            : station.hasLowBattery
              ? "Poca batería"
              : "Disponible"}
        </Text>
      </View>
      <Text style={styles.address}>{station.direccion}</Text>
      <View style={styles.row}>
        <Text style={styles.info}>
          {station.availableBikes} bicis disponibles
        </Text>
        <Text style={styles.info}>{station.puestos_disponibles} puestos</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#F5F7F7",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  name: {
    fontSize: 18,
    fontWeight: "700",
    color: Colors.text,
  },
  status: {
    fontSize: 14,
    fontWeight: "700",
  },
  address: {
    color: Colors.muted,
    marginTop: 8,
    marginBottom: 12,
  },
  info: {
    color: Colors.text,
    fontWeight: "600",
  },
});
