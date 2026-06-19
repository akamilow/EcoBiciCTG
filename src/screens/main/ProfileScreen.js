import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Colors } from "../../constants/theme";
import { useAuth } from "../../context/AuthContext";

export default function ProfileScreen() {
  const { user, addBalance, logout } = useAuth();

  if (!user) {
    return null;
  }

  const handleRecharge = async (amount) => {
    try {
      await addBalance(amount);
      Alert.alert("Recarga exitosa", `Se agregó $${amount} a tu saldo.`);
    } catch (_error) {
      Alert.alert("Error", "No se pudo recargar el saldo.");
    }
  };

  const progress = Math.min(user.puntos_ecoverde / 1000, 1);

  return (
    <View style={styles.container}>
      <View style={styles.headerCard}>
        <View style={styles.avatar}>
          {
            <Text style={styles.avatarText}>
              {user.nombre_completo.charAt(0).toUpperCase()}
            </Text>
          }
        </View>
        <View>
          <Text style={styles.name}>{user.nombre_completo}</Text>
          <Text style={styles.email}>{user.email}</Text>
        </View>
      </View>

      <View style={styles.balanceCard}>
        <Text style={styles.sectionTitle}>Saldo disponible</Text>
        <Text style={styles.balanceValue}>${Math.round(user.saldo)}</Text>
        <View style={styles.rechargeRow}>
          {[5000, 10000, 20000].map((amount) => (
            <TouchableOpacity
              key={amount}
              style={styles.rechargeButton}
              onPress={() => handleRecharge(amount)}
            >
              <Text style={styles.rechargeText}>+${amount}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.pointsCard}>
        <Text style={styles.sectionTitle}>Puntos EcoVerde</Text>
        <Text style={styles.pointsValue}>{user.puntos_ecoverde} pts</Text>
        <View style={styles.progressBackground}>
          <View
            style={[styles.progressFill, { width: `${progress * 100}%` }]}
          />
        </View>
        <Text style={styles.progressLabel}>
          {Math.round(progress * 100)}% hacia el siguiente nivel
        </Text>
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={logout}>
        <Text style={styles.logoutText}>Cerrar sesión</Text>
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
  headerCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginBottom: 24,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: "#FFF",
    fontSize: 30,
    fontWeight: "700",
  },
  name: {
    color: Colors.text,
    fontSize: 22,
    fontWeight: "700",
  },
  email: {
    color: Colors.muted,
    marginTop: 4,
  },
  balanceCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 18,
    marginBottom: 18,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  sectionTitle: {
    color: Colors.muted,
    fontWeight: "700",
    marginBottom: 12,
  },
  balanceValue: {
    color: Colors.text,
    fontSize: 28,
    fontWeight: "800",
    marginBottom: 16,
  },
  rechargeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  rechargeButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
  },
  rechargeText: {
    color: "#FFF",
    fontWeight: "700",
  },
  pointsCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 18,
    marginBottom: 18,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  pointsValue: {
    color: Colors.text,
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 12,
  },
  progressBackground: {
    width: "100%",
    height: 14,
    borderRadius: 12,
    backgroundColor: "#E7F2F1",
    overflow: "hidden",
  },
  progressFill: {
    height: 14,
    borderRadius: 12,
    backgroundColor: Colors.primary,
  },
  progressLabel: {
    color: Colors.muted,
    marginTop: 10,
  },
  logoutButton: {
    backgroundColor: Colors.danger,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
  },
  logoutText: {
    color: "#FFF",
    fontWeight: "700",
  },
});
