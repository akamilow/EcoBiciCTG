import { Ionicons } from "@expo/vector-icons";
import { useIsFocused, useNavigation } from "@react-navigation/native";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import MapView, { Marker } from "react-native-maps";
import StationCard from "../../components/StationCard";
import { Colors } from "../../constants/theme";
import { useAuth } from "../../context/AuthContext";
import {
  fetchAvailableBikesByStation,
  fetchStations,
  getBikeById,
} from "../../database/bikeService";
import { cleanExpiredReservations } from "../../database/reservationService";

const initialRegion = {
  latitude: 10.409,
  longitude: -75.544,
  latitudeDelta: 0.07,
  longitudeDelta: 0.07,
};

export default function HomeMapScreen() {
  const navigation = useNavigation();
  const { user, refreshUser } = useAuth();
  const isFocused = useIsFocused();
  const [stations, setStations] = useState([]);
  const [selectedStation, setSelectedStation] = useState(null);
  const [stationBikes, setStationBikes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);

  const loadStations = useCallback(async () => {
    try {
      setLoading(true);
      await cleanExpiredReservations();
      await refreshUser();
      const stationData = await fetchStations();
      const stationItems = await Promise.all(
        stationData.map(async (station) => {
          const availableBikes = await fetchAvailableBikesByStation(station.id);
          const lowBattery = availableBikes.some(
            (bike) => bike.nivel_bateria <= 30,
          );
          return {
            ...station,
            availableBikes: availableBikes.length,
            availableList: availableBikes,
            hasLowBattery: lowBattery,
            markerColor:
              availableBikes === 0
                ? "#D32F2F"
                : lowBattery
                  ? "#F57C00"
                  : "#007A7A",
          };
        }),
      );
      setStations(stationItems);
      if (selectedStation) {
        const updated = stationItems.find(
          (item) => item.id === selectedStation.id,
        );
        setSelectedStation(updated || null);
        setStationBikes(updated?.availableList ?? []);
      }
    } catch (error) {
      console.error("Failed to load stations", error);
      Alert.alert("Error", "No se pudieron cargar las estaciones.");
    } finally {
      setLoading(false);
      setHasLoaded(true);
    }
  }, [refreshUser, selectedStation]);

  useEffect(() => {
    if (isFocused) {
      loadStations();
    }
  }, [isFocused, loadStations]);

  const handleSelectStation = async (station) => {
    setSelectedStation(station);
    setStationBikes(station.availableList || []);
  };

  const handleReserve = async (bike) => {
    if (!user) {
      Alert.alert("Necesitas iniciar sesión");
      return;
    }

    if (user.saldo < 2000) {
      Alert.alert(
        "Saldo insuficiente",
        "Necesitas al menos $2.000 COP para reservar.",
      );
      return;
    }

    if (user.reservation) {
      Alert.alert(
        "Reserva activa",
        "Ya tienes una reserva o viaje en curso. Finaliza o cancela esa reserva antes de crear una nueva.",
      );
      return;
    }

    try {
      const freshBike = await getBikeById(bike.id);
      if (!freshBike || freshBike.estado !== "disponible") {
        Alert.alert(
          "Bicicleta no disponible",
          "Esta bicicleta ya no está disponible. Selecciona otra.",
        );
        loadStations();
        return;
      }
    } catch (error) {
      console.error("Error verificando la bicicleta", error);
      Alert.alert("Error", "No se pudo verificar la disponibilidad de la bicicleta.");
      return;
    }

    navigation.navigate("Reserve", { bike, station: selectedStation });
  };

  const renderBikeItem = ({ item }) => (
    <View style={styles.bikeCard}>
      <View style={styles.bikeRow}>
        <Text style={styles.bikeTitle}>{item.modelo}</Text>
        <Text style={styles.batteryText}>{item.nivel_bateria}%</Text>
      </View>
      <Text style={styles.bikeSubtitle}>Serie: {item.numero_serie}</Text>
      <TouchableOpacity
        style={styles.reserveButton}
        onPress={() => handleReserve(item)}
      >
        <Text style={styles.reserveButtonText}>Reservar</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.headerCard}>
        <View>
          <Text style={styles.greeting}>
            Hola, {user?.nombre_completo.split(" ")[0] ?? "Usuario"}
          </Text>
          <Text style={styles.subtext}>
            Saldo disponible: ${Math.round(user?.saldo ?? 0)}
          </Text>
        </View>
        <View style={styles.balanceBadge}>
          <Text style={styles.balanceBadgeText}>
            ${Math.round(user?.saldo ?? 0)}
          </Text>
        </View>
      </View>

      <View style={styles.mapWrapper}>
        <MapView
          style={styles.map}
          initialRegion={initialRegion}
          showsUserLocation={false}
        >
          {stations.map((station) => (
            <Marker
              key={station.id}
              coordinate={{
                latitude: station.latitud,
                longitude: station.longitud,
              }}
              pinColor={station.markerColor}
              onPress={() => handleSelectStation(station)}
            >
              <View
                style={[
                  styles.marker,
                  { backgroundColor: station.markerColor },
                ]}
              />
            </Marker>
          ))}
        </MapView>
      </View>

      {loading && !hasLoaded && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      )}

      {selectedStation && (
        <View style={styles.bottomSheet}>
          <StationCard station={selectedStation} />
          <Text style={styles.sectionTitle}>Bicicletas disponibles</Text>
          {stationBikes.length > 0 ? (
            <FlatList
              data={stationBikes}
              keyExtractor={(item) => item.id.toString()}
              renderItem={renderBikeItem}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.bikeList}
            />
          ) : (
            <Text style={styles.emptyText}>
              No hay bicicletas disponibles en esta estación.
            </Text>
          )}
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setSelectedStation(null)}
          >
            <Ionicons name="close-circle" size={28} color={Colors.text} />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerCard: {
    backgroundColor: Colors.surface,
    padding: 14,
    margin: 12,
    borderRadius: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  greeting: {
    fontSize: 20,
    fontWeight: "700",
    color: Colors.text,
  },
  subtext: {
    color: Colors.muted,
    marginTop: 4,
  },
  balanceBadge: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
  },
  balanceBadgeText: {
    color: "#FFF",
    fontWeight: "700",
  },
  mapWrapper: {
    flex: 1,
    overflow: "hidden",
  },
  map: {
    width: "100%",
    height: "100%",
  },
  marker: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: "#FFF",
  },
  bottomSheet: {
    position: "absolute",
    left: 12,
    right: 12,
    bottom: 12,
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 18,
    maxHeight: 360,
    minHeight: 220,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 12,
    color: Colors.text,
  },
  bikeList: {
    paddingLeft: 0,
  },
  bikeCard: {
    width: 240,
    minHeight: 150,
    backgroundColor: "#F7F7F7",
    borderRadius: 16,
    padding: 14,
    marginRight: 12,
  },
  bikeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  bikeTitle: {
    fontWeight: "700",
    color: Colors.text,
  },
  batteryText: {
    color: Colors.primary,
    fontWeight: "700",
  },
  bikeSubtitle: {
    color: Colors.muted,
    marginBottom: 12,
  },
  reserveButton: {
    backgroundColor: Colors.accent,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 12,
  },
  reserveButtonText: {
    color: "#FFF",
    fontWeight: "700",
  },
  emptyText: {
    color: Colors.muted,
    marginBottom: 12,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.75)",
  },
  closeButton: {
    position: "absolute",
    right: 12,
    top: 12,
    padding: 10,
    backgroundColor: Colors.surface,
    borderRadius: 20,
    zIndex: 10,
  },
});
