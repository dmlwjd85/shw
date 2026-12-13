// 스토어 앱에서만 불러오는 광고. 표지 화면 아래 배너 하나만 쓴다.
import {
  AdMob,
  BannerAdPluginEvents,
  BannerAdPosition,
  BannerAdSize,
  MaxAdContentRating,
} from "@capacitor-community/admob";
import config from "../store.config.json";

let made = false,
  visible = false,
  ready: Promise<void> | undefined,
  queue = Promise.resolve();

// 어린이가 함께 쓰는 앱이라 모든 요청을 아동 대상으로 표시하고, 전체 이용가 광고만 받는다.
async function start() {
  await AdMob.initialize({
    tagForChildDirectedTreatment: true,
    maxAdContentRating: MaxAdContentRating.General,
  });
  // 광고를 불러오지 못하면 배너가 치워진다. 다음에 표지로 돌아올 때 다시 요청한다.
  await AdMob.addListener(BannerAdPluginEvents.FailedToLoad, () => {
    made = false;
    visible = false;
  });
  // 배너가 화면을 가리지 않게 그 높이를 CSS(--ad)로 넘긴다. 숨기거나 광고가 없으면 0이다.
  await AdMob.addListener(BannerAdPluginEvents.SizeChanged, ({ height }) =>
    document.documentElement.style.setProperty("--ad", height + "px"),
  );
}

async function set(on: boolean) {
  if (on === visible) return;
  if (!on) await AdMob.hideBanner();
  else if (made) await AdMob.resumeBanner();
  else {
    await AdMob.showBanner({
      // 광고 단위 ID를 정하기 전에는 구글의 시험 광고가 나온다.
      adId: config.admobBannerId,
      isTesting: !config.admobBannerId,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      // 맞춤 광고를 쓰지 않는다.
      npa: true,
    });
    made = true;
  }
  visible = on;
}

/** 배너를 보이거나 숨긴다. 광고를 불러오지 못해도 게임은 그대로 된다. */
export function banner(on: boolean) {
  queue = queue
    .then(async () => {
      await (ready ??= start());
      await set(on);
    })
    .catch(() => {});
}
