import { useRouter } from "expo-router";

import { useToastStore } from "@/store/toast-store";

/**
 * Returns `goHome(message?)`: closes every screen opened on top of the tabs
 * (e.g. Profile → Accounts), shows the Dashboard and, optionally, a short
 * confirmation toast. Used after an edit/delete/password change completes.
 */
export function useGoHome() {
  const router = useRouter();
  const showToast = useToastStore((state) => state.show);

  return (message?: string) => {
    // dismissTo pops the stack back to the tabs instead of pushing a new
    // Dashboard, so "Back" never returns to the screen that was just closed.
    router.dismissTo("/(tabs)/dashboard");
    if (message) showToast(message);
  };
}
