import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createStore, type Play } from "./store";

const stage = "shw.stage.v1",
  collection = "shw.collection.v1";
function setup(owned: string[] = []) {
  const sync = vi
    .fn<Play["sync"]>()
    .mockResolvedValue({ owned, pending: [], retry: [] });
  const prices = vi
    .fn<Play["prices"]>()
    .mockResolvedValue({
      prices: { [stage]: "₩1,900", [collection]: "₩7,900" },
    });
  const buy = vi.fn<Play["buy"]>().mockResolvedValue(undefined);
  let notify: Parameters<Play["addListener"]>[1];
  const store = createStore(
    {
      sync,
      prices,
      buy,
      cached: async () => ({ owned }),
      addListener: async (_, listener) => {
        notify = listener;
      },
    },
    () => true,
    () => {},
  );
  return {
    store,
    sync,
    prices,
    buy,
    cancel: () => notify({ status: "cancelled" }),
  };
}
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", globalThis);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
describe("보호자 확장팩", () => {
  it("구매를 복원하고 연결이 끊기면 유지하되 환불 후에는 다시 잠근다", async () => {
    const { store, sync } = setup([stage]);
    sync.mockRejectedValueOnce(new Error("offline"));
    await store.start();
    expect(store.count).toBe(165);
    expect(store.panel()).toContain("다시 시도");
    await store.refresh(true);
    expect(store.panel()).toContain("중복 제외");
    expect(store.panel()).toContain("구매 내역을 복원");
    sync.mockResolvedValueOnce({ owned: [collection], pending: [], retry: [] });
    await store.refresh();
    expect(store.count).toBe(293);
    expect(store.panel().match(/보유 중/g)).toHaveLength(6);
    sync.mockResolvedValueOnce({ owned: [], pending: [], retry: [] });
    await store.refresh();
    expect(store.count).toBe(130);
  });
  it("보류와 승인 오류는 전집과 중복 구매를 막지만 아이템을 열지 않는다", async () => {
    const { store, sync } = setup();
    sync.mockResolvedValueOnce({
      owned: [],
      pending: [stage],
      retry: ["shw.weather.v1"],
    });
    await store.start();
    expect(store.panel()).toContain("승인 대기");
    expect(store.panel()).toContain("확인 중");
    expect(store.panel()).toContain("중복 제외");
    expect(store.count).toBe(130);
  });
  it("가격이 없으면 구매를 시작하지 않는다", async () => {
    const { store, prices } = setup();
    prices.mockResolvedValueOnce({ prices: {} });
    await store.start();
    expect(store.panel().match(/판매 대기/g)).toHaveLength(6);
    expect(store.panel()).not.toContain("₩");
  });
  it("최종 확인한 가격으로 한 번만 요청하고 결제창 표시나 취소로 아이템을 열지 않는다", async () => {
    const { store, buy, cancel } = setup();
    await store.start();
    const buttons = [{ onclick: vi.fn() }, { onclick: vi.fn() }];
    const dialog = {
      querySelectorAll: () => buttons,
      close: vi.fn(),
      showModal: vi.fn(),
    } as unknown as HTMLDialogElement;
    store.confirmOrder(dialog, 0);
    expect(buy).not.toHaveBeenCalled();
    buttons[1].onclick();
    buttons[1].onclick();
    await vi.advanceTimersByTimeAsync(1);
    expect(buy).toHaveBeenCalledTimes(1);
    expect(buy).toHaveBeenCalledWith({ sku: stage, price: "₩1,900" });
    expect(store.count).toBe(130);
    cancel();
    await vi.advanceTimersByTimeAsync(1);
    expect(store.panel()).toContain("취소");
    expect(store.count).toBe(130);
  });
});
