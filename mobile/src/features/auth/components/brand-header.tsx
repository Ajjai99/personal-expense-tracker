import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, Text, View } from "react-native";

import { Colors, FontSize } from "@/theme";

/**
 * Wallet-and-coin logo, app name and tagline shown at the top of the auth screens.
 * The hex colours here are one-off brand artwork, so they stay local instead
 * of being added to the theme.
 */
export default function BrandHeader() {
  return (
    <View style={styles.container}>
      {/* Logo: soft glow behind a gradient wallet with a ₹ coin on top. */}
      <View style={styles.logoArea} accessible accessibilityLabel="Expense Tracker logo">
        <View style={styles.logoGlow} />

        <View style={styles.coin}>
          <Text style={styles.coinText}>₹</Text>
        </View>

        <LinearGradient colors={["#A855F7", "#7538E8", "#5425C9"]} style={styles.wallet}>
          <MaterialCommunityIcons name="wallet-outline" size={72} color="#F6ECFF" />
          <View style={styles.walletFlap} />
          <View style={styles.walletButton} />
        </LinearGradient>
      </View>

      <Text style={styles.title} accessibilityRole="header">
        Expense <Text style={styles.titleAccent}>Tracker</Text>
      </Text>
      <Text style={styles.tagline}>Track · Budget · Save</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
  },
  logoArea: {
    height: 182,
    width: 170,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 5,
  },
  logoGlow: {
    position: "absolute",
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: "#7134DA",
    opacity: 0.12,
  },
  wallet: {
    width: 102,
    height: 76,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#BA85FF",
    elevation: 12,
    shadowColor: "#963FFF",
    shadowOpacity: 0.45,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 3 },
  },
  walletFlap: {
    position: "absolute",
    right: -4,
    top: 32,
    width: 31,
    height: 23,
    backgroundColor: "#7844E3",
    borderRadius: 7,
    borderWidth: 1,
    borderColor: "#C5A2FF",
  },
  walletButton: {
    position: "absolute",
    right: 3,
    top: 39,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#D9C4FF",
  },
  coin: {
    position: "absolute",
    zIndex: 2,
    top: 12,
    width: 39,
    height: 39,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.orange,
    borderWidth: 3,
    borderColor: "#FFCF67",
    shadowColor: "#F59E0B",
    shadowOpacity: 0.65,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  coinText: {
    color: Colors.text,
    fontSize: FontSize.xl,
    fontWeight: "bold",
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.xxl,
    fontWeight: "800",
    letterSpacing: -0.8,
  },
  titleAccent: {
    color: Colors.primaryLight,
  },
  tagline: {
    color: Colors.textSoft,
    fontSize: 14,
    marginTop: 7,
    letterSpacing: 0.2,
  },
});
