// 스토어 앱에서만 불러오는 구글 플레이 결제. 앱 로그인 없이 기기의 플레이스토어 계정으로 결제된다.
import { NativePurchases, PURCHASE_TYPE } from "@capgo/native-purchases";

// 안드로이드는 결제 상태를 숫자 문자열로 준다. "1"이 결제 완료, "2"는 결제 대기다.
const paid = (state?: string) => state === undefined || state === "1";

/** 이 계정이 결제를 마친 상품 ID. 스토어에 물어보지 못하면 예외가 난다. */
export async function purchased() {
  const { purchases } = await NativePurchases.getPurchases({
    productType: PURCHASE_TYPE.INAPP,
  });
  return purchases
    .filter((t) => paid(t.purchaseState))
    .map((t) => t.productIdentifier);
}

/** 스토어에 등록된 가격 표시(예: ₩3,300). 등록되지 않은 상품은 빠진다. */
export async function prices(ids: string[]) {
  if (!ids.length) return {};
  const { products } = await NativePurchases.getProducts({
    productIdentifiers: ids,
    productType: PURCHASE_TYPE.INAPP,
  });
  return Object.fromEntries(products.map((p) => [p.identifier, p.priceString]));
}

/** 결제 창을 연다. 결제가 끝나면 true. 취소하거나 실패하면 예외가 난다. */
export async function buy(id: string) {
  const t = await NativePurchases.purchaseProduct({
    productIdentifier: id,
    productType: PURCHASE_TYPE.INAPP,
    quantity: 1,
  });
  return paid(t.purchaseState);
}
