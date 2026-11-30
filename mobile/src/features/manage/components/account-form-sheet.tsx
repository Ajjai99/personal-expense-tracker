import { useState } from "react";

import FormSheet from "@/components/ui/form-sheet";
import IconInput from "@/components/ui/icon-input";
import { toApiError } from "@/services/api-error";
import { useFinanceStore } from "@/store/finance-store";
import type { Account } from "@/types/finance";

import { NAME_MAX_LENGTH, validateMask, validateName } from "../manage-logic";

interface AccountFormSheetProps {
  visible: boolean;
  /** The account being edited, or undefined to create a new one. */
  account?: Account;
  onClose: () => void;
  /** Called after a successful save, before the sheet closes. */
  onSaved?: (mode: "created" | "updated") => void;
  /** Shows a "Delete account" button (edit mode only). */
  onDelete?: (account: Account) => void;
}

/**
 * Create / edit an account: a name and the optional last 4 digits of the card.
 * Render with a fresh `key` each time it opens so the fields start from `account`.
 */
export default function AccountFormSheet({
  visible,
  account,
  onClose,
  onSaved,
  onDelete,
}: AccountFormSheetProps) {
  const addAccount = useFinanceStore((state) => state.addAccount);
  const editAccount = useFinanceStore((state) => state.editAccount);

  const [name, setName] = useState(account?.name ?? "");
  const [mask, setMask] = useState(account?.mask ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSave() {
    const problem = validateName(name) ?? validateMask(mask);
    if (problem) {
      setError(problem);
      return;
    }

    const trimmedMask = mask.trim();
    setIsSaving(true);
    try {
      if (account) {
        // `null` tells the server to remove digits that were there before.
        await editAccount(account.id, { name: name.trim(), mask: trimmedMask || null });
      } else {
        await addAccount({ name: name.trim(), mask: trimmedMask || undefined });
      }
      onSaved?.(account ? "updated" : "created");
      onClose();
    } catch (saveError) {
      setError(toApiError(saveError).message);
      setIsSaving(false);
    }
  }

  return (
    <FormSheet
      visible={visible}
      title={account ? "Edit account" : "New account"}
      submitLabel={account ? "Save changes" : "Save account"}
      onSubmit={() => void handleSave()}
      onClose={onClose}
      isSubmitting={isSaving}
      error={error}
      destructiveLabel={account && onDelete ? "Delete account" : undefined}
      onDestructive={account && onDelete ? () => onDelete(account) : undefined}
    >
      <IconInput
        icon="wallet-outline"
        value={name}
        onChangeText={(text) => {
          setName(text);
          setError(null);
        }}
        placeholder="Account name, e.g. HDFC Credit Card"
        accessibilityLabel="Account name"
        maxLength={NAME_MAX_LENGTH}
        autoCapitalize="words"
        autoFocus={!account}
      />
      <IconInput
        icon="card-outline"
        value={mask}
        onChangeText={(text) => {
          setMask(text.replace(/\D/g, ""));
          setError(null);
        }}
        placeholder="Last 4 digits (optional)"
        accessibilityLabel="Last 4 digits"
        keyboardType="number-pad"
        maxLength={4}
      />
    </FormSheet>
  );
}
