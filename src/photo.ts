// 스토어 앱에서 완성한 사진을 기기에 저장한다. 웹의 내려받기 링크는 앱 안에서 동작하지 않는다.
type Gallery = {
  savePng(options: { name: string; data: string }): Promise<void>;
};
let gallery: Gallery | undefined;

// 파일 이름에 쓸 수 없는 글자를 빼고 .png를 붙인다.
export function fileName(title: string) {
  const safe = title
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\.+/, "");
  return (safe || "별빛 옷장") + ".png";
}

// 갤러리에 바로 저장하고, 그럴 수 없는 기기에서는 공유 창을 연다.
// 화면에 띄울 안내 문구를 돌려준다.
export async function savePhoto(dataUrl: string, title: string) {
  const name = fileName(title),
    data = dataUrl.slice(dataUrl.indexOf(",") + 1);
  const { registerPlugin } = await import("@capacitor/core");
  gallery ??= registerPlugin<Gallery>("Gallery");
  try {
    await gallery.savePng({ name, data });
    return "사진을 갤러리에 저장했어요.";
  } catch {
    // 안드로이드 9 이하처럼 갤러리 저장을 지원하지 않는 곳에서는 공유 창으로 넘어간다.
  }
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([
    import("@capacitor/filesystem"),
    import("@capacitor/share"),
  ]);
  const { uri } = await Filesystem.writeFile({
    path: name,
    data,
    directory: Directory.Cache,
  });
  try {
    await Share.share({ files: [uri] });
  } catch (e) {
    // 공유 창을 그냥 닫은 것은 실패가 아니다.
    if (!/cancel/i.test(e instanceof Error ? e.message : String(e))) throw e;
  }
  return "";
}
