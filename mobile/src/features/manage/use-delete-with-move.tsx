import { useState } from "react";

import OptionSheet from "@/components/ui/option-sheet";
import { toApiError } from "@/services/api-error";
import { showDialog } from "@/store/dialog-store";

import { describeUsage } from "./manage-logic";

interface Deletable {
  id: string;
  name: string;
}

interface DeleteWithMoveOptions<T extends Deletable> {
  /** "category" or "account", used in messages. */
  noun: string;
  /** How many transactions use this item. */
  countUsage: (item: T) => number;
  /** Items that may take over its transactions. */
  moveTargets: (item: T) => T[];
  /** Performs the delete (with a move target when needed). */
  remove: (id: string, moveToId?: string) => Promise<void>;
  /** Called after a successful delete. */
  onDeleted?: (item: T) => void;
}

/**
 * Delete flow shared by categories and accounts:
 * - unused → confirm, then delete;
 * - in use → pick where its transactions go, confirm, then move + delete.
 *
 * Returns `startDelete(item)` and the picker element to render.
 */
export function useDeleteWithMove<T extends Deletable>({
  noun,
  countUsage,
  moveTargets,
  remove,
  onDeleted,
}: DeleteWithMoveOptions<T>) {
  const [deleting, setDeleting] = useState<T | null>(null);

  async function runDelete(item: T, moveTo?: T) {
    try {
      await remove(item.id, moveTo?.id);
      onDeleted?.(item);
    } catch (error) {
      showDialog(`Couldn't delete ${noun}`, toApiError(error).message);
    }
  }

  function startDelete(item: T) {
    const used = countUsage(item);

    if (used === 0) {
      showDialog(`Delete "${item.name}"?`, `This ${noun} isn't used by any transactions.`, [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => void runDelete(item) },
      ]);
      return;
    }

    if (moveTargets(item).length === 0) {
      showDialog(
        `Can't delete "${item.name}"`,
        `It's used by ${describeUsage(used)} and there's no other ${noun} to move them to. ` +
          `Create another ${noun} first.`,
      );
      return;
    }

    setDeleting(item); // opens the "move to" picker below
  }

  function confirmMove(item: T, target: T) {
    const used = describeUsage(countUsage(item));
    showDialog(
      `Delete "${item.name}"?`,
      `Its ${used} will be moved to "${target.name}". This can't be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Move and delete",
          style: "destructive",
          onPress: () => void runDelete(item, target),
        },
      ],
    );
  }

  const targets = deleting ? moveTargets(deleting) : [];
  const picker = (
    <OptionSheet
      visible={deleting !== null}
      title={
        deleting
          ? `Move ${describeUsage(countUsage(deleting))} from "${deleting.name}" to…`
          : ""
      }
      options={targets.map((target) => ({ value: target.id, label: target.name }))}
      onSelect={(targetId) => {
        const target = targets.find((t) => t.id === targetId);
        if (deleting && target) confirmMove(deleting, target);
      }}
      onClose={() => setDeleting(null)}
    />
  );

  return { startDelete, picker };
}
