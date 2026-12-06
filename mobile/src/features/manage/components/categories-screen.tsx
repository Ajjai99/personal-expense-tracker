import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ScreenHeader, { useGoBack } from "@/components/layout/screen-header";
import { useGoHome } from "@/hooks/use-go-home";
import { useFinanceStore } from "@/store/finance-store";
import { Colors, Spacing } from "@/theme";
import type { Category } from "@/types/finance";

import { categoryMoveTargets, countCategoryUsage, describeUsage } from "../manage-logic";
import { useDeleteWithMove } from "../use-delete-with-move";
import AddButton from "./add-button";
import CategoryFormSheet from "./category-form-sheet";
import ManageRow from "./manage-row";

/** Which form is open: a new category, an existing one, or none. */
type Editor = { category?: Category } | null;

/**
 * Manage Categories (from Profile, or "+ New" in Add Expense):
 * list, add, edit name/icon/colour, delete (moving transactions if needed).
 *
 * After an edit or delete the user is taken to the Dashboard with a confirmation.
 *
 * Route params: `create=1` opens the "New category" form straight away, and
 * the screen closes after saving (used from Add Expense).
 */
export default function CategoriesScreen() {
  const goBack = useGoBack();
  const params = useLocalSearchParams<{ create?: string }>();
  const openedToCreate = params.create !== undefined;

  const categories = useFinanceStore((state) => state.categories);
  const transactions = useFinanceStore((state) => state.transactions);
  const removeCategory = useFinanceStore((state) => state.removeCategory);
  const goHome = useGoHome();

  const [editor, setEditor] = useState<Editor>(openedToCreate ? {} : null);
  const [editorKey, setEditorKey] = useState(0);

  const { startDelete, picker } = useDeleteWithMove<Category>({
    noun: "category",
    countUsage: (category) => countCategoryUsage(transactions, category.id),
    moveTargets: (category) => categoryMoveTargets(categories, category),
    remove: removeCategory,
    onDeleted: (category) => goHome(`"${category.name}" deleted`),
  });

  function openEditor(category?: Category) {
    setEditorKey((key) => key + 1);
    setEditor({ category });
  }

  function closeEditor() {
    setEditor(null);
    // Opened just to create one from Add Expense: go straight back there.
    if (openedToCreate) goBack();
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <ScreenHeader title="Categories" />

      <ScrollView contentContainerStyle={styles.content}>
        {categories.map((category) => (
          <ManageRow
            key={category.id}
            icon={category.icon}
            color={category.color}
            title={category.name}
            subtitle={describeUsage(countCategoryUsage(transactions, category.id))}
            onPress={() => openEditor(category)}
          />
        ))}

        <AddButton label="Add category" onPress={() => openEditor()} />
      </ScrollView>

      {editor && (
        <CategoryFormSheet
          key={editorKey}
          visible
          category={editor.category}
          onClose={closeEditor}
          // Edits finish on the Dashboard; adding keeps you here (or returns to Add Expense).
          onSaved={() => {
            if (editor.category) goHome("Category updated");
          }}
          onDelete={(category) => {
            setEditor(null);
            startDelete(category);
          }}
        />
      )}
      {picker}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
    gap: Spacing.sm,
  },
});
