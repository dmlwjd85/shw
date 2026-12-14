import { expect, it } from "vitest";
import {
  fresh,
  hasCuffs,
  seasons,
  outfitNames,
  save,
  groups,
  places,
  counts,
  escapeText,
  isHat,
  hatNames,
  headDecor,
  firstHat,
  toggleGrip,
  gripSide,
  handheld,
  faces,
} from "./content";
import { art, asset, handBox } from "./doll";
it("새 페이지는 추가하고 편집은 원래 자리를 유지한다", () => {
  const a = fresh(0),
    b = fresh(5);
  const pages = save(save([], a), b);
  expect(save(pages, { ...a, title: "벚꽃" })).toEqual([
    { ...a, title: "벚꽃" },
    b,
  ]);
  expect(a.title).toBe(places[0]);
});
it("모든 배경과 소품을 렌더링한다", () => {
  expect(groups.flat().sort((a, b) => a - b)).toEqual(places.map((_, i) => i));
  for (const bg of groups.flat())
    expect(art(fresh(bg).items)).not.toMatch(/undefined|="NaN/);
  for (let j = 0; j < 5; j++)
    for (let k = 0; k < counts[j]; k++) {
      const p = fresh(0);
      p.items[j] = k;
      expect(art(p.items, j)).not.toMatch(/undefined|="NaN/);
    }
});
it("이름은 텍스트로만 표시한다", () =>
  expect(escapeText('<"&')).toBe("&lt;&quot;&amp;"));
it("옷장과 인형에 그림 파일을 사용하고 기존 작품의 소품 번호를 유지한다", () => {
  const old = [1, 2, 4, 4, 0, 2];
  {
    const drawing = art(old);
    expect(drawing.match(/<image /g)).toHaveLength(7);
    expect(drawing).not.toContain("<text");
  }
  for (const tab of [3, 4, 5, 6]) {
    for (let index = 0; index < counts[tab]; index++) {
      const items = [...old];
      items[tab] = index;
      expect(art(items, tab)).toContain("<image href=");
    }
  }
  expect(old).toEqual([1, 2, 4, 4, 0, 2]);
});
import { Spring } from "./motion";
it("가벼운 바람이 멎으면 옷자락도 자연스럽게 멈춘다", () => {
  const hem = new Spring(3.2);
  for (let i = 0; i < 30; i++) hem.step(1, 1 / 30);
  expect(hem.value).toBeGreaterThan(0.8);
  for (let i = 0; i < 120; i++) hem.step(0, 1 / 30);
  expect(Math.abs(hem.value)).toBeLessThan(0.001);
});
import {
  collectionFor,
  firstLongSkirt,
  longSkirts,
  collections,
  wardrobeIndex,
  looks,
} from "./content";
it("아이돌 코디와 드레스, 긴치마, 신발, 장식에 빠지거나 겹치는 번호가 없다", () => {
  expect(looks).toHaveLength(collections[0].count);
  for (const tab of [1, 2, 3, 4]) {
    const ids = (tab === 2 ? collections : [{ count: counts[tab] }]).flatMap(
      ({ count }, set) =>
        Array.from({ length: count }, (_, i) => wardrobeIndex(tab, i, set)),
    );
    expect(ids.sort((a, b) => a - b)).toEqual(
      Array.from({ length: counts[tab] }, (_, i) => i),
    );
  }
});
it("두 인형의 뒷머리와 앞머리 사이에 의상과 손을 그리고 장식을 얹는다", () => {
  for (let a = 0; a < counts[0]; a++)
    for (let b = 0; b < counts[1]; b++)
      for (let n = 0; n < counts[2]; n++) {
        const decoration = n % counts[4];
        const svg = art([a, b, n, n % counts[3], decoration, -1]);
        expect(svg).not.toMatch(/undefined|NaN/);
        expect(svg).toMatch(/class="gown".*class="hands".*class="head"/s);
        if (!isHat(decoration))
          expect(svg).toMatch(
            /class="back-hair".*class="gown".*class="head".*feFuncA/s,
          );
        else expect(svg).not.toContain('class="back-hair"');
        expect(svg.match(/class="hands"/g)).toHaveLength(1);
        const ids = new Set(
          Array.from(svg.matchAll(/ id="([^"]+)"/g), (m) => m[1]),
        );
        for (const [, ref] of svg.matchAll(/(?:href="#|url\(#)([a-zA-Z0-9]+)/g))
          expect(ids.has(ref)).toBe(true);
      }
});

it("옷장에는 인형의 손을 제외한 의상 그림만 표시한다", () => {
  for (let n = 0; n < counts[2]; n++) {
    const svg = art([1, 3, n, 0, -1, -1], 2);
    expect(svg).not.toContain('class="hands"');
    expect(svg.match(/<image /g)).toHaveLength(1);
  }
});
import { place, fitHead, unpack } from "./stickers";
import { illustration, stickerGraphic } from "./doll";
import { props, pets } from "./content";
it("예전 작품의 장식과 동물을 한 번만 꺼내고 기존 스티커 위치를 유지한다", () => {
  const p = fresh(9);
  p.stickers.push({ n: 0, x: 10, y: 30, size: 20, angle: 30 });
  unpack(p);
  unpack(p);
  expect(p.items.slice(4)).toEqual([-1, -1]);
  expect(p.stickers.map((s) => s.kind)).toEqual([undefined, "acc", "pet"]);
  expect(illustration(p)).toContain("translate(32 150) rotate(30)");
});
it("헤드셋 4종은 머리 모양에 맞추고 직접 옮긴 소품은 그대로 둔다", () => {
  const p = fresh(12);
  unpack(p);
  place(p, "acc", 21, 30, 20);
  for (let a = 0; a < 2; a++)
    for (let b = 0; b < counts[1]; b++)
      for (let n = 20; n < 24; n++) {
        p.items[0] = a;
        p.items[1] = b;
        place(p, "acc", n);
        fitHead(p);
        expect(p.stickers).toHaveLength(2);
        expect(p.stickers[0]).toMatchObject({ x: 30, y: 20, fitted: false });
        expect(p.stickers[1]).toMatchObject({ n, x: 50, fitted: true });
        expect(illustration(p)).not.toMatch(/NaN|undefined/);
      }
});
it("소품 여러 개와 동물을 함께 붙여서 저장할 수 있다", () => {
  const p = fresh(12);
  unpack(p);
  props.forEach((_, n) => place(p, "prop", n));
  place(p, "pet", 2);
  const page = JSON.parse(JSON.stringify(save([], p)))[0];
  expect(page.stickers).toHaveLength(props.length + 2);
  expect(illustration(page).match(/<image /g)).toHaveLength(props.length + 7);
});
it("모든 코디에는 소매 아래에 손 그림 두 장만 있고 손 모양을 덧그리지 않는다", () => {
  for (let a = 0; a < 2; a++)
    for (let n = 0; n < counts[2]; n++) {
      const svg = art([a, 8, n, 8, -1, -1]);
      const hands = svg.split('<g class="hands">')[1].split("</g>")[0];
      expect(hands.match(/<image /g)).toHaveLength(2);
      expect(hands).not.toMatch(/<path|<use/);
      // A short sleeve needs the complete arm. A jacket already covers the wrist.
      expect(svg.includes("cuffs")).toBe(hasCuffs(n));
      for (const side of [0, 1]) {
        expect(hands).toContain(asset("arm" + (2 * a + side)));
      }
    }
});
import { backdrop } from "./doll";
it("모든 배경의 기본 인형과 기존에 직접 옮긴 귀마개는 저장 후에도 유효하다", () => {
  for (let bg = 0; bg < places.length; bg++) {
    const p = fresh(bg);
    unpack(p);
    place(p, "acc", 22, 30, 32);
    const moved = { ...p.stickers.at(-1) };
    fitHead(p);
    expect(p.stickers.at(-1)).toEqual(moved);
    expect(backdrop(bg)).not.toMatch(/NaN|undefined/);
    expect(illustration(p)).not.toMatch(/NaN|undefined/);
  }
});
it("모자 세트와 머리 장식은 중복 없이 소품 번호를 유지한다", () => {
  const ids = headDecor.concat(hatNames.map((_, i) => firstHat + i));
  expect(ids.sort((a, b) => a - b)).toEqual(
    Array.from({ length: counts[4] }, (_, i) => i),
  );
});
it("모자를 입으면 기존 헤어와 헤드셋이 가려지고 벗으면 원래 헤어가 돌아온다", () => {
  for (let a = 0; a < counts[0]; a++)
    for (let b = 0; b < counts[1]; b++)
      for (let i = 0; i < hatNames.length; i++) {
        const p = fresh(12);
        p.items[0] = a;
        p.items[1] = b;
        unpack(p);
        place(p, "prop", 1, 5, 7);
        place(p, "acc", 24 + ((i + 1) % 8));
        const n = firstHat + i;
        expect(place(p, "acc", n, 48, 10)).toBe(-1);
        expect(p.stickers.map((s) => s.kind)).toEqual(["prop"]);
        const saved = JSON.parse(JSON.stringify(p));
        fitHead(saved);
        unpack(saved);
        const svg = illustration(saved);
        const set = asset((i < 4 ? "beret" : "cap") + (4 * a + (i % 4)));
        expect(svg).toContain(set);
        expect(art(saved.items, 4)).toContain(set);
        expect(svg).not.toContain(asset("acc" + n));
        const hair = asset((a ? "k" : "h") + b);
        expect(svg).not.toContain(hair);
        expect(svg.match(/class="head"/g)).toHaveLength(1);
        saved.items[4] = -1;
        expect(illustration(saved)).toContain(hair);
      }
});
it("예전 작품의 착용 모자를 세트로 바꾸고 배경에 놓은 스티커는 보존한다", () => {
  const p = fresh(1);
  const legacy = {
    kind: "acc" as const,
    n: 24,
    size: 38,
    angle: 0,
    x: 50,
    y: 8,
  };
  const loose = { ...legacy, x: 83, y: 73, fitted: false };
  p.items[4] = -1;
  p.stickers = [loose, { ...legacy, fitted: true }];
  fitHead(p);
  fitHead(p);
  unpack(p);
  expect(p.items[4]).toBe(24);
  expect(p.stickers).toEqual([loose]);
  place(p, "acc", 22);
  expect(p.items[4]).toBe(-1);
  expect(p.stickers.at(-1)).toMatchObject({ n: 22, fitted: true });
});
it("한 손씩 바꾸고 내려놓아도 반대 손의 소품과 기존 스티커를 보존한다", () => {
  const page = fresh(12);
  unpack(page);
  place(page, "prop", 1, 75, 50);
  const old = structuredClone(page.stickers);
  toggleGrip(page, 1);
  toggleGrip(page, 0);
  expect(page.held).toEqual({ bent: 1, down: 0 });
  toggleGrip(page, 4);
  expect(page.held).toEqual({ bent: 1, down: 4 });
  toggleGrip(page, 1);
  expect(page.held).toEqual({ down: 4 });
  toggleGrip(page, 7);
  expect(page.held).toEqual({ down: 4 });
  expect(page.stickers).toEqual(old);
  const restored = JSON.parse(JSON.stringify(save([], page)))[0];
  expect(illustration(restored)).toContain(asset("grip4_0"));
  delete restored.held;
  expect(illustration(restored)).toContain(asset("arm1"));
});
it("각 인형과 의상에 손을 포함한 소품 그림을 한 번만 입힌다", () => {
  for (let a = 0; a < 2; a++)
    for (let n = 0; n < counts[2]; n++)
      for (const prop of handheld) {
        const p = fresh(12);
        p.items = [a, 1, n, 8, 24, -1];
        toggleGrip(p, prop);
        const svg = illustration(p);
        const side = gripSide(prop);
        expect(
          svg.split(asset("grip" + prop + (prop < 12 ? "_" + a : ""))),
        ).toHaveLength(2);
        if (prop < props.length)
          expect(svg).not.toContain(asset("prop" + prop));
        expect(svg).not.toMatch(/NaN|undefined/);
        if (hasCuffs(n))
          expect(svg).not.toContain(
            asset("arm" + (a * 2 + Number(side === "down"))),
          );
        else expect(svg).toContain(side === "down" ? "wristR" : "wristL");
        if (side === "bent")
          expect(svg).toMatch(/class="head".*class="carried"/s);
      }
});
it("얼굴 미리보기와 완성 그림에서 헤어와 모자를 유지한다", () => {
  for (let a = 0; a < 2; a++)
    for (let index = 0; index < counts[1] + hatNames.length; index++) {
      const p = fresh(0);
      const hat = index >= counts[1];
      p.items = [
        a,
        hat ? 0 : index,
        20,
        8,
        hat ? firstHat + index - counts[1] : -1,
        -1,
      ];
      for (let face = 0; face < faces.length; face++) {
        p.face = face;
        const preview = art(p.items, 0, undefined, "", {}, face);
        const drawing = illustration(p);
        const images = Array.from(
          preview.matchAll(/<image href="([^"]+)"/g),
          (m) => m[1],
        );
        expect(images).toHaveLength(face ? 2 : 1);
        for (const name of images) expect(drawing).toContain(name);
        if (face)
          expect(images[1]).toBe(
            asset("face" + (a * (faces.length - 1) + face - 1)),
          );
        for (const [, ref] of preview.matchAll(
          /(?:href="#|url\(#)([a-zA-Z0-9]+)/g,
        ))
          expect(preview).toContain('id="' + ref + '"');
        expect(drawing).not.toMatch(/NaN|undefined/);
      }
    }
});
it("이전 작품은 기본 표정으로 열고 손에 든 소품 크기는 각 손에 저장한다", () => {
  const p = fresh(12);
  Reflect.deleteProperty(p, "face");
  expect(illustration(p)).not.toContain('class="expression"');
  toggleGrip(p, 1);
  toggleGrip(p, 0);
  p.held.scale = { bent: 3, down: -2 };
  const page = save([], structuredClone(p))[0];
  expect(page.held.scale).toEqual({ bent: 3, down: -2 });
  toggleGrip(page, 3);
  expect(page.held.scale).toEqual({ down: -2 });
  toggleGrip(page, 0);
  expect(page.held.scale).toEqual({});
});
it("크기 조절 후에도 손 그림을 추가하지 않고 모든 소품의 선택 영역을 맞춘다", () => {
  for (let n = 0; n < counts[2]; n++)
    for (const prop of handheld) {
      const p = fresh(0);
      p.items[2] = n;
      toggleGrip(p, prop);
      const side = gripSide(prop);
      const sizes = [-2, 0, 3].map((step) => {
        p.held.scale = { [side]: step };
        const box = handBox(n, p.held, side);
        const svg = illustration(p);
        expect(
          svg.split(asset("grip" + prop + (prop < 12 ? "_0" : ""))),
        ).toHaveLength(2);
        expect(box + svg).not.toMatch(/NaN|undefined/);
        return Number(box.match(/height:([^%]+)/)?.[1]);
      });
      expect(sizes[0]).toBeLessThan(sizes[1]);
      expect(sizes[1]).toBeLessThan(sizes[2]);
    }
});
it("기존 작품 번호를 유지하고 긴치마의 밑단과 양손 위치를 복원한다", () => {
  expect([0, 19, 20, 31].map(collectionFor)).toEqual([1, 1, 0, 0]);
  expect(firstLongSkirt).toBe(32);
  for (let i = 0; i < longSkirts.length; i++) {
    const p = fresh(12);
    const n = firstLongSkirt + i;
    p.items[2] = n;
    toggleGrip(p, 1);
    toggleGrip(p, 0);
    const restored = JSON.parse(JSON.stringify(save([], p)))[0];
    const set = collectionFor(restored.items[2]);
    expect(collections[set].name).toBe("긴치마");
    expect(wardrobeIndex(2, i, set)).toBe(n);
    const drawing = illustration(restored);
    expect(drawing).toContain(asset("d" + n));
    const thumb = art(p.items, 2);
    const height = Number(thumb.match(/height="([\d.]+)"/)?.[1]);
    expect(height).toBeGreaterThan(300);
    expect(124 + height).toBeLessThan(460);
    expect(drawing).toContain(asset("grip1_0"));
    expect(drawing).toContain(asset("grip0_0"));
  }
});
it("마이크 크기와 관계없이 한 장의 그림으로 손목 위치를 고정한다", () => {
  for (let a = 0; a < 2; a++)
    for (let n = 0; n < counts[2]; n++) {
      const p = fresh(12);
      p.items = [a, 4, n, 9, -1, -1];
      toggleGrip(p, 1);
      const placements = new Set<string>();
      for (const step of [-2, -1, 0, 1, 2, 3]) {
        p.held.scale = { bent: step };
        const svg = illustration(p);
        expect(svg).not.toContain(asset("arm" + a * 2));
        const sprite = Array.from(
          svg.matchAll(/<image [^>]+>/g),
          (m) => m[0],
        ).filter((tag) => tag.includes(asset("grip1_" + a)));
        expect(sprite).toHaveLength(1);
        placements.add(sprite[0]);
      }
      expect(placements.size).toBe(1);
    }
});
it("긴소매에서는 마이크의 윗팔을 숨기고 반팔에서는 소매까지 이어 준다", () => {
  for (let n = 0; n < counts[2]; n++)
    for (const skin of [0, 1])
      for (const step of [-2, -1, 0, 1, 2, 3]) {
        const svg = art([skin, 8, n, 0, -1, -1], -1, undefined, "", {
          bent: 1,
          scale: { bent: step },
        });
        const arm = /id="handle\d+arm"/.test(svg);
        const cut = svg.match(/id="handle\d+gripOnly"><path d="([^"]+)"/);
        expect(arm).toBe(!hasCuffs(n) && step !== 0);
        if (hasCuffs(n) && step === 0) {
          // The upper arm ends 47 units from the left of the painting.
          // Leave the wrist and the prop on the other side of the cut.
          const tag = svg.match(/<image [^>]+>/g)!.find((image) =>
            image.includes(asset("grip1_" + skin)),
          )!;
          const x = Number(tag.match(/ x="([\d.]+)"/)![1]);
          const y = Number(tag.match(/ y="([\d.]+)"/)![1]);
          const corner = cut?.[1].match(/^M0 ([\d.]+)H([\d.]+)V0H320V500H0Z$/);
          expect(Number(corner?.[1]) - y).toBeCloseTo(64.5);
          expect(Number(corner?.[2]) - x).toBeCloseTo(47);
        } else expect(cut).toBeNull();
      }
});
it("모자나 헤어를 바꿔도 표정 그림의 가로세로 비율을 유지한다", () => {
  for (const a of [0, 1])
    for (let i = 0; i < counts[1] + hatNames.length; i++) {
      const hat = i >= counts[1];
      const thumb = art(
        [a, hat ? 0 : i, 20, 8, hat ? firstHat + i - counts[1] : -1, -1],
        0,
        undefined,
        "",
        {},
        1,
      );
      const scale = Number(
        thumb.match(
          /class="expression" transform="translate\([^)]+\) scale\(([\d.]+) 1\)/,
        )?.[1],
      );
      const [w, h] = Array.from(
        thumb.matchAll(/<image [^>]*width="([\d.]+)" height="([\d.]+)"/g),
      )
        .at(-1)!
        .slice(1)
        .map(Number);
      expect((w * scale) / h).toBeCloseTo(300 / 368, 4);
    }
});
import { weather } from "./motion";
it("사계절과 날씨에 맞는 코디로 새 페이지를 열고 24벌의 소매와 신발을 복원한다", () => {
  expect(outfitNames).toHaveLength(counts[2] - 20);
  for (const [index, season] of seasons.entries()) {
    expect(season.outfits).toHaveLength(6);
    for (const bg of [groups[0][index], groups[4][index]]) {
      const page = fresh(bg);
      const set = collectionFor(page.items[2]);
      expect(collections[set].name).toBe(season.name);
      expect(season.shoes).toContain(page.items[3]);
      expect(weather(bg).includes("weather")).toBe(bg >= 13);
      for (let i = 0; i < 6; i++) {
        const n = wardrobeIndex(2, i, set);
        page.items[2] = n;
        page.items[3] = 16 + i;
        const svg = illustration(JSON.parse(JSON.stringify(page)));
        expect(outfitNames[n - 20]).toBe(season.outfits[i]);
        expect(svg.includes("cuffs")).toBe(season.name !== "여름");
        expect(svg).toContain(asset("shoe" + (16 + i)));
        expect(svg).not.toMatch(/NaN|undefined/);
      }
    }
  }
});

it("백팩은 등 뒤에, 끈은 옷 위와 앞머리 사이에 놓이고 안경은 얼굴과 함께 복원된다", () => {
  for (let outfit = 0; outfit < counts[2]; outfit++) {
    for (let i = 0; i < 12; i++) {
      const page = fresh(15);
      page.items = [i % 2, i % 2 ? 14 : 8, outfit, 16, i % 3 ? -1 : 24, -1];
      page.worn = { glasses: i, bag: i };
      toggleGrip(page, 1);
      toggleGrip(page, 12);
      const drawing = illustration(JSON.parse(JSON.stringify(page)));
      expect(drawing).not.toMatch(/NaN|undefined/);
      expect(drawing).toMatch(/class="head".*class="spectacles"/s);
      expect(drawing.split(asset("bag" + i))).toHaveLength(2);
      if (i < 6) {
        expect(drawing.indexOf(asset("bag" + i))).toBeLessThan(
          drawing.indexOf('class="gown"'),
        );
        expect(drawing).toMatch(/class="gown".*class="straps".*class="head"/s);
      } else
        expect(drawing).toMatch(
          /class="gown".*class="shoulder-bag".*class="head"/s,
        );
    }
  }
});
it("옛 작품에는 가방과 안경을 덧씌우지 않고, 양손에 다른 소품을 들어도 손목은 고정된다", () => {
  const page = fresh(12);
  const old = JSON.parse(JSON.stringify(page));
  delete old.worn;
  expect(illustration(old)).not.toMatch(/spectacles|shoulder-bag|class="pack"/);
  for (const prop of [3, 5, 8, 18, 19, 20, 21, 22, 23]) {
    toggleGrip(page, prop);
    page.held.down = 14;
    const rotations = new Set(
      [-2, 0, 3].map((step) => {
        page.held.scale = { bent: step };
        const drawing = illustration(page);
        expect(drawing).toContain(asset("grip14"));
        return drawing.match(/rotate\((-\d+ [\d.]+ [\d.]+)\)/)?.[1];
      }),
    );
    expect(rotations.size).toBe(1);
    expect(rotations.has(undefined)).toBe(false);
  }
});

it("기존 동물 번호를 유지하고 북극 동물 두 마리를 먼저 보여 준다", () => {
  expect(pets.slice(0, 3)).toEqual(["고양이", "토끼", "강아지"]);
  const ids = pets.map((_, pos) => wardrobeIndex(5, pos, 0));
  expect(ids).toEqual([7, 8, 9, 10, 11, 0, 1, 2, 3, 4, 5, 6]);
  const page = fresh(13);
  for (const i of ids) {
    page.items[5] = i;
    expect(art(page.items, 5)).toContain(asset("pet" + i));
  }
});
it("동물은 빈자리에 붙고 저장한 위치, 방향, 크기와 회전이 유지된다", () => {
  const p = fresh(13);
  for (const i of [3, 4, 5, 6]) place(p, "pet", i);
  expect(new Set(p.stickers.map((s) => [s.x, s.y].join(","))).size).toBe(4);
  const free = p.stickers.splice(1, 1)[0];
  const again = place(p, "pet", 4);
  expect(p.stickers[again]).toEqual(free);
  const index = place(p, "pet", 3, 74, 37);
  const right = p.stickers[index];
  right.angle = 30;
  right.size = 35;
  expect(stickerGraphic(right, true)).toContain("scale(-1 1)");
  expect(stickerGraphic({ ...right, x: 16 }, true)).not.toContain(
    "scale(-1 1)",
  );
  expect(stickerGraphic({ ...right, n: 2 }, true)).not.toContain("scale(-1 1)");
  const restored = JSON.parse(JSON.stringify(save([], p)))[0];
  expect(restored.stickers).toEqual(p.stickers);
  const svg = illustration(restored);
  for (const i of [3, 4, 5, 6]) expect(svg).toContain(asset("pet" + i));
  expect(svg).toContain("rotate(30)");
});

it("북극 동물은 양쪽에서 왼쪽 위를 보고 아홉 마리 모두 자리가 있다", () => {
  const p = fresh(16);
  expect(pets.slice(7, 9)).toEqual(["아기 북극여우", "아기 북극곰"]);
  for (const n of [7, 8, 0, 1, 2, 3, 4, 5, 6]) {
    const s = p.stickers[place(p, "pet", n)];
    if (n === 7 || n === 8)
      for (const x of [15, 85])
        expect(stickerGraphic({ ...s, x })).not.toContain("scale(-1 1)");
  }
  expect(new Set(p.stickers.map((s) => [s.x, s.y].join(","))).size).toBe(9);
  expect(p.stickers[0].x).toBeGreaterThan(50);
});
it("장대비와 함박눈에만 강수 캔버스를 한 장씩 쓴다", () => {
  places.forEach((_, bg) => {
    expect(weather(bg).match(/<canvas/g) ?? []).toHaveLength(
      [15, 16].includes(bg) ? 1 : 0,
    );
  });
  expect(weather(15)).toContain('data-precipitation="rain"');
  expect(weather(16)).toContain('data-precipitation="snow"');
});

import { sleeveFit } from "./sleeves";
it("반팔마다 팔을 소매 입구에 맞추고 팔찌와 가방의 중심을 일치시킨다", () => {
  for (let n = 0; n < counts[2]; n++) {
    if (hasCuffs(n)) continue;
    const fit = sleeveFit(n);
    const [scale, , skew, , shift] = fit.right
      .slice(7, -1)
      .split(" ")
      .map(Number);
    expect(scale * 220.5 + skew * fit.dy + shift).toBeCloseTo(fit.dx);
    const drawing = art([0, 10, n, 0, -1, -1]);
    expect(drawing).toContain(fit.left);
    expect(drawing).toContain(fit.right);
    expect(drawing).toMatch(
      /class="hands".*clip-path="url\(#doll\d+sleeve\)"/s,
    );
    const left = Number(
      handBox(n, { down: 0 }, "down").match(/^left:([\d.]+)/)?.[1],
    );
    expect(left * 3.2 + 35).toBeCloseTo(fit.dx);
  }
});

it("긴치마 여섯 벌은 빈손의 팔 그림을 손목까지만 표시한다", () => {
  for (const skin of [0, 1])
    for (const i of longSkirts.keys()) {
      const page = fresh(12);
      page.items = [skin, 8, firstLongSkirt + i, 0, -1, -1];
      const clip = illustration(page).match(
        /<clipPath id="[^"]*cuffsL"><path d="([^"]+)"/,
      )?.[1];
      expect(clip).toMatch(/l5 -6\s*H260/);
      page.held = { bent: 1 };
      expect(illustration(page)).toContain(asset("grip1_" + skin));
    }
});

it("바지와 트레이닝복은 저장한 번호를 유지하고 신발 양쪽을 밑단에 맞춘다", () => {
  for (let n = 62; n < 74; n++) {
    const set = collectionFor(n);
    expect(collections[set].name).toBe(n < 68 ? "바지" : "트레이닝복");
    const page = fresh(12);
    page.items[2] = n;
    for (let shoe = 0; shoe < counts[3]; shoe++) {
      page.items[3] = shoe;
      const saved = JSON.parse(JSON.stringify(save([], page)))[0];
      for (const seated of [false, true]) {
        const svg = illustration(saved, seated);
        expect(svg).toContain(asset("d" + n));
        expect(svg.split(asset("shoe" + shoe))).toHaveLength(2);
        expect(svg.match(/<use href="#doll\d+pair"/g)).toHaveLength(2);
        expect(svg).not.toMatch(/NaN|undefined|Infinity/);
        if (seated)
          expect(svg).toMatch(/kneecap.*id="doll\d+sleeve".*class="hands"/s);
      }
    }
  }
});
