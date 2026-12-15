import storeApp from "../capacitor.config.json" with { type: "json" };
import { bundle, packs } from "./products.ts";

// Google Play 상품 등록과 향후 구매 검증에 쓸 패키지명과 상품 ID.
// 가격은 스토어에서 읽고 여기에는 넣지 않는다.
export const playCatalog = {
  packageName: storeApp.appId,
  appName: storeApp.appName,
  products: [...bundle.includes.map((key) => packs[key]), bundle].map(
    ({ name, sku }) => ({
      productId: sku,
      name,
      type: "inapp",
      consumable: false,
    }),
  ),
};

// 체험판이나 다른 앱에서 발생한 구매를 등록된 상품으로 취급하지 않는다.
// 패키지명과 상품 일치 여부만 확인한다. 영수증의 유효성은 별도로 검증해야 한다.
export function matchesPlayProduct(packageName: string, productId: string) {
  return (
    packageName === playCatalog.packageName &&
    playCatalog.products.some((p) => p.productId === productId)
  );
}
