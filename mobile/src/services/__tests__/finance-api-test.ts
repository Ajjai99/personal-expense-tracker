import { api } from "@/services/api-client";
import {
  fetchAccounts,
  fetchAllTransactions,
  fromApiTransaction,
  normalizeTimestamp,
} from "@/services/finance-api";

jest.mock("@/services/api-client", () => ({
  api: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
}));

const get = jest.mocked(api.get);

const apiTransaction = {
  id: "t1",
  type: "transfer" as const,
  amount: 3_000_000,
  categoryId: null,
  accountId: "everyday",
  toAccountId: "savings",
  merchant: "Transfer to Savings",
  note: null,
  date: "2026-11-02T09:00:00Z",
  isRecurring: true,
};

beforeEach(() => get.mockReset());

it("turns the API's nulls into undefined so app types stay unchanged", () => {
  expect(fromApiTransaction(apiTransaction)).toEqual({
    ...apiTransaction,
    categoryId: undefined,
    note: undefined,
    date: "2026-11-02T09:00:00.000Z",
  });
});

it("normalises server timestamps to millisecond ISO strings", () => {
  expect(normalizeTimestamp("2026-11-29T13:17:24.552123Z")).toBe("2026-11-29T13:17:24.552Z");
  expect(normalizeTimestamp("2026-11-29T04:54:00Z")).toBe("2026-11-29T04:54:00.000Z");
  expect(fromApiTransaction({ ...apiTransaction, date: "2026-11-02T09:00:00.5Z" }).date).toBe(
    "2026-11-02T09:00:00.500Z",
  );
});

it("maps account masks the same way", async () => {
  get.mockResolvedValue({ data: [{ id: "cash", name: "Cash", mask: null }] });
  expect(await fetchAccounts()).toEqual([{ id: "cash", name: "Cash", mask: undefined }]);
});

it("follows pages until nextOffset is null", async () => {
  get
    .mockResolvedValueOnce({ data: { items: [apiTransaction], nextOffset: 1000 } })
    .mockResolvedValueOnce({ data: { items: [{ ...apiTransaction, id: "t2" }], nextOffset: null } });

  const all = await fetchAllTransactions();

  expect(all.map((t) => t.id)).toEqual(["t1", "t2"]);
  expect(get).toHaveBeenNthCalledWith(1, "/transactions", { params: { limit: 1000, offset: 0 } });
  expect(get).toHaveBeenNthCalledWith(2, "/transactions", {
    params: { limit: 1000, offset: 1000 },
  });
});
