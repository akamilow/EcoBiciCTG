import { StyleSheet, Text, View } from "react-native";

export default function BikeMarker({ color, label }) {
  return (
    <View style={[styles.marker, { backgroundColor: color || "#007A7A" }]}>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  marker: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  label: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
});
