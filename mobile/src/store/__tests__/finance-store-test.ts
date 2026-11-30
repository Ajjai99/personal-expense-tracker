import { ApiError } from "@/services/api-error";
import * as financeApi from "@/services/finance-api";
import { useFinanceStore } from "@/store/finance-store";
import {
  createdOnServer,
  makeTransaction,
  testAccounts,
  testBudgets,
  testCategories,
} from "@/test-utils/fixtures";

jest.mock("@/services/finance-api");

const api = jest.mocked(financeApi);

const older = makeTransaction({ id: "older", date: "2026-11-01T10:00:00Z" });
const newer = makeTransaction({ id: "newer", date: "2026-11-02T10:00:00Z" });

beforeEach(() => {
  jest.resetAllMocks();
  useFinanceStore.getState().reset();
  api.fetchCategories.mockResolvedValue(testCategories);
  api.fetchAccounts.mockResolvedValue(testAccounts);
  api.fetchBudgets.mockResolvedValue(testBudgets);
  api.fetchAllTransactions.mockResolvedValue([older, newer]);
});

describe("load", () => {
  it("fetches everything and sorts transactions newest first", async () => {
    await useFinanceStore.getState().load();

    expect(useFinanceStore.getState()).toMatchObject({
      status: "ready",
      categories: testCategories,
      accounts: testAccounts,
      budgets: testBudgets,
      error: null,
    });
    expect(useFinanceStore.getState().transactions.map((t) => t.id)).toEqual(["newer", "older"]);
  });

  it("reports a failed first load", async () => {
    api.fetchAllTransactions.mockRejectedValue(new ApiError("Can't reach the server."));
    await useFinanceStore.getState().load();

    expect(useFinanceStore.getState()).toMatchObject({
      status: "error",
      error: "Can't reach the server.",
    });
  });

  it("keeps showing existing data when a refresh fails", async () => {
    await useFinanceStore.getState().load();
    api.fetchAllTransactions.mockRejectedValue(new ApiError("Can't reach the server."));

    await useFinanceStore.getState().load();

    const state = useFinanceStore.getState();
    expect(state.status).toBe("ready");
    expect(state.isRefreshing).toBe(false);
    expect(state.transactions).toHaveLength(2);
    expect(state.error).toBe("Can't reach the server.");
  });
});

describe("changes", () => {
  beforeEach(async () => {
    await useFinanceStore.getState().load();
  });

  it("adds what the server returns, in date order", async () => {
    api.createTransaction.mockImplementation(async (input) => createdOnServer(input));
    const { id: _id, ...input } = makeTransaction({ date: "2026-11-03T10:00:00Z" });

    const created = await useFinanceStore.getState().addTransaction(input);

    expect(created.id).toMatch(/^server-/);
    expect(useFinanceStore.getState().transactions[0]).toEqual(created);
  });

  it("removes a transaction immediately and restores it if the server refuses", async () => {
    let rejectDelete: (error: Error) => void = () => {};
    api.deleteTransaction.mockReturnValue(
      new Promise((_resolve, reject) => {
        rejectDelete = reject;
      }),
    );

    const pending = useFinanceStore.getState().deleteTransaction("newer");
    expect(useFinanceStore.getState().transactions.map((t) => t.id)).toEqual(["older"]);

    rejectDelete(new ApiError("Transaction not found.", 404));
    await expect(pending).rejects.toThrow("Transaction not found.");
    expect(useFinanceStore.getState().transactions.map((t) => t.id)).toEqual(["newer", "older"]);
  });

  it("reset forgets everything (used on logout)", () => {
    useFinanceStore.getState().reset();
    expect(useFinanceStore.getState()).toMatchObject({
      status: "idle",
      transactions: [],
      categories: [],
    });
  });
});

describe("categories and accounts", () => {
  beforeEach(async () => {
    await useFinanceStore.getState().load();
    jest.clearAllMocks();
  });

  it("adds and edits a category in place", async () => {
    const pets = { id: "pets", name: "Pets", icon: "paw-outline" as const, color: "#FF8800", kind: "expense" as const };
    api.createCategory.mockResolvedValue(pets);
    api.updateCategory.mockResolvedValue({ ...pets, name: "Pet care" });

    await useFinanceStore.getState().addCategory({ name: "Pets", icon: "paw-outline", color: "#FF8800", kind: "expense" });
    await useFinanceStore.getState().editCategory("pets", { name: "Pet care" });

    const names = useFinanceStore.getState().categories.map((c) => c.name);
    expect(names).toContain("Pet care");
    expect(names).not.toContain("Pets");
  });

  it("reloads everything after deleting, so moved transactions are up to date", async () => {
    api.deleteAccount.mockResolvedValue();
    await useFinanceStore.getState().removeAccount("savings", "everyday");

    expect(api.deleteAccount).toHaveBeenCalledWith("savings", "everyday");
    expect(api.fetchAllTransactions).toHaveBeenCalledTimes(1);
  });

  it("passes server errors (e.g. duplicate names) to the caller", async () => {
    api.createAccount.mockRejectedValue(new ApiError('You already have an account named "Cash".', 409));
    await expect(useFinanceStore.getState().addAccount({ name: "Cash" })).rejects.toThrow(
      'You already have an account named "Cash".',
    );
    expect(useFinanceStore.getState().accounts).toEqual(testAccounts);
  });
});

describe("refresh spinner", () => {
  beforeEach(async () => {
    await useFinanceStore.getState().load();
  });

  it("shows the spinner only for a pull-to-refresh", async () => {
    const seen: boolean[] = [];
    const unsubscribe = useFinanceStore.subscribe((state) => seen.push(state.isRefreshing));

    await useFinanceStore.getState().load({ pullToRefresh: true });
    expect(seen).toContain(true);
    expect(useFinanceStore.getState().isRefreshing).toBe(false);

    seen.length = 0;
    await useFinanceStore.getState().load(); // background reload
    expect(seen).not.toContain(true);
    unsubscribe();
  });

  it("never turns the spinner on when reloading after a delete", async () => {
    const seen: boolean[] = [];
    const unsubscribe = useFinanceStore.subscribe((state) => seen.push(state.isRefreshing));
    api.deleteAccount.mockResolvedValue();

    await useFinanceStore.getState().removeAccount("savings", "everyday");

    expect(api.fetchAllTransactions).toHaveBeenCalled();
    expect(seen).not.toContain(true);
    unsubscribe();
  });
});
