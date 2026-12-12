import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { Colors } from "@/theme";
import { tapFeedback } from "@/utils/haptics";

/*
 * Opening animation shown over the app at launch: a ₹ note and two coins drop
 * into a wallet, sink inside, the flap closes, then everything fades into the
 * first screen. Matches the "App launch" board in the design canvas.
 *
 * Its first frame is exactly the native splash image
 * (assets/images/splash-icon.png: 194 × 194 on lavender, centred), so the
 * hand-over from the native splash is invisible. Coordinates below are in
 * that same 194 × 194 box.
 */

/** Size of the box the wallet is drawn in; equals `imageWidth` in app.json. */
const BOX = 194;

/** Milestones in ms from mount: the whole animation lasts 3 s. */
const T = {
  flapStart: 1560,
  flapClosed: 1860,
  /** The app name is fully shown from here... */
  nameShown: 2100,
  /** ...and held on screen until the splash may fade out. */
  closed: 2640,
  exit: 360,
};

const dropEasing = Easing.bezier(0.5, 0, 0.6, 1.4);
const flapEasing = Easing.bezier(0.3, 0, 0.3, 1.3);
/** How far the money sinks after landing so it is hidden behind the pocket. */
const SINK = 72;

interface LaunchAnimationProps {
  /** True once the app knows where to go (session restored). */
  ready: boolean;
  /** Called on first layout: the native splash can now be hidden. */
  onShown: () => void;
  /** Called after the fade-out; unmount the animation then. */
  onFinish: () => void;
}

export default function LaunchAnimation({ ready, onShown, onFinish }: LaunchAnimationProps) {
  const [closed, setClosed] = useState(false);
  const exiting = useRef(false);

  const note = useSharedValue(-420);
  const coin1 = useSharedValue(-460);
  const coin2 = useSharedValue(-480);
  const squash = useSharedValue(0);
  const flap = useSharedValue(180);
  const name = useSharedValue(0);
  const fade = useSharedValue(0);

  useEffect(() => {
    note.value = withSequence(
      withDelay(300, withTiming(0, { duration: 540, easing: dropEasing })),
      withDelay(600, withTiming(SINK, { duration: 360, easing: Easing.in(Easing.quad) })),
    );
    coin1.value = withSequence(
      withDelay(780, withTiming(0, { duration: 420, easing: dropEasing })),
      withDelay(240, withTiming(SINK, { duration: 360, easing: Easing.in(Easing.quad) })),
    );
    coin2.value = withSequence(
      withDelay(1080, withTiming(0, { duration: 420, easing: dropEasing })),
      withTiming(SINK, { duration: 300, easing: Easing.in(Easing.quad) }),
    );
    // The wallet squashes as each piece lands and as the flap shuts.
    const bump = (delay: number, amount: number) =>
      [
        withDelay(delay, withTiming(amount, { duration: 60 })),
        withTiming(0, { duration: 60 }),
      ] as const;
    squash.value = withSequence(
      ...bump(810, 1),
      ...bump(180, 0.67),
      ...bump(180, 0.67),
      ...bump(360, 0.83),
    );
    flap.value = withDelay(
      T.flapStart,
      withTiming(0, { duration: T.flapClosed - T.flapStart, easing: flapEasing }),
    );
    name.value = withDelay(1800, withTiming(1, { duration: T.nameShown - 1800 }));

    const haptic = setTimeout(tapFeedback, T.flapClosed);
    const done = setTimeout(() => setClosed(true), T.closed);
    return () => {
      clearTimeout(haptic);
      clearTimeout(done);
    };
  }, [note, coin1, coin2, squash, flap, name]);

  // Leave once the wallet is shut AND the app knows its first screen.
  useEffect(() => {
    if (!closed || !ready || exiting.current) return;
    exiting.current = true;
    fade.value = withTiming(
      1,
      { duration: T.exit, easing: Easing.in(Easing.quad) },
      (finished) => {
        if (finished) scheduleOnRN(onFinish);
      },
    );
  }, [closed, ready, fade, onFinish]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: 1 - fade.value,
    transform: [{ scale: 1 + fade.value * 0.08 }],
  }));
  const walletStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: 1 + squash.value * 0.06 }, { scaleY: 1 - squash.value * 0.06 }],
  }));
  const noteStyle = useAnimatedStyle(() => ({ transform: [{ translateY: note.value }] }));
  const coin1Style = useAnimatedStyle(() => ({ transform: [{ translateY: coin1.value }] }));
  const coin2Style = useAnimatedStyle(() => ({ transform: [{ translateY: coin2.value }] }));
  // One flap, drawn twice: behind the money while open (past 90°), in front once shut.
  const flapOpenStyle = useAnimatedStyle(() => ({
    opacity: flap.value > 90 ? 1 : 0,
    transform: [{ perspective: 600 }, { rotateX: `${flap.value}deg` }],
  }));
  const flapShutStyle = useAnimatedStyle(() => ({
    opacity: flap.value > 90 ? 0 : 1,
    transform: [{ perspective: 600 }, { rotateX: `${flap.value}deg` }],
  }));
  const nameStyle = useAnimatedStyle(() => ({
    opacity: name.value,
    transform: [{ translateY: (1 - name.value) * 8 }],
  }));

  return (
    <Animated.View
      style={[styles.overlay, overlayStyle]}
      onLayout={onShown}
      accessible
      accessibilityLabel="Personal Expense Tracker is opening"
    >
      <View style={styles.box}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.squashOrigin, walletStyle]}>
          <Animated.View style={[styles.flap, flapOpenStyle]}>
            <View style={styles.clasp} />
          </Animated.View>
          <View style={styles.back} />

          <Animated.View style={[styles.note, noteStyle]}>
            <Text style={styles.noteText}>₹</Text>
          </Animated.View>
          <Animated.View style={[styles.coin, styles.coin1, coin1Style]}>
            <Text style={styles.coinText}>₹</Text>
          </Animated.View>
          <Animated.View style={[styles.coin, styles.coin2, coin2Style]}>
            <Text style={[styles.coinText, styles.coin2Text]}>₹</Text>
          </Animated.View>

          <View style={styles.front}>
            <View style={styles.stitching} />
          </View>
          <Animated.View style={[styles.flap, flapShutStyle]}>
            <View style={styles.clasp} />
          </Animated.View>
        </Animated.View>

        <Animated.Text style={[styles.name, nameStyle]} numberOfLines={1}>
          Personal Expense Tracker
        </Animated.Text>
      </View>
    </Animated.View>
  );
}

const WALLET_LEFT = 2;
const WALLET_WIDTH = 190;

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 100,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.primary,
  },
  box: {
    width: BOX,
    height: BOX,
  },
  squashOrigin: {
    transformOrigin: "bottom",
  },
  flap: {
    position: "absolute",
    left: WALLET_LEFT,
    top: 66,
    width: WALLET_WIDTH,
    height: 66,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
    backgroundColor: Colors.charcoal,
    transformOrigin: "top",
  },
  clasp: {
    position: "absolute",
    right: 22,
    bottom: 14,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 4,
    borderColor: Colors.walletInner,
    backgroundColor: Colors.lemon,
  },
  back: {
    position: "absolute",
    left: WALLET_LEFT,
    top: 66,
    width: WALLET_WIDTH,
    height: 128,
    borderRadius: 26,
    backgroundColor: Colors.walletInner,
  },
  note: {
    position: "absolute",
    left: 32,
    top: 38,
    width: 130,
    height: 70,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: Colors.charcoal,
    backgroundColor: Colors.lemon,
    alignItems: "center",
    justifyContent: "center",
  },
  noteText: {
    color: Colors.charcoal,
    fontSize: 30,
    fontWeight: "800",
  },
  coin: {
    position: "absolute",
    borderWidth: 3,
    borderColor: Colors.charcoal,
    backgroundColor: Colors.lemon,
    alignItems: "center",
    justifyContent: "center",
  },
  coin1: {
    left: 24,
    top: 54,
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  coin2: {
    left: 126,
    top: 58,
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  coinText: {
    color: Colors.charcoal,
    fontSize: 20,
    fontWeight: "800",
  },
  coin2Text: {
    fontSize: 18,
  },
  front: {
    position: "absolute",
    left: WALLET_LEFT,
    top: 98,
    width: WALLET_WIDTH,
    height: 96,
    borderRadius: 26,
    backgroundColor: Colors.charcoal,
  },
  stitching: {
    position: "absolute",
    top: 10,
    right: 10,
    bottom: 10,
    left: 10,
    borderRadius: 18,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: Colors.primary,
  },
  name: {
    position: "absolute",
    top: BOX + 40,
    left: -80,
    right: -80,
    textAlign: "center",
    color: Colors.charcoal,
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
});
