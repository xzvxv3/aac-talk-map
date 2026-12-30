import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, distanceText } from "../src/places/places.ts";
import { fromKakao } from "../src/places/kakao.ts";
import { searchExamples } from "../src/places/demo.ts";

test("카카오 코드가 상세 분류 문구보다 우선한다", () => {
  for (const [code, type] of Object.entries({
    HP8: "health",
    PM9: "health",
    FD6: "food",
    CE7: "food",
    SW8: "travel",
    PO3: "office",
  })) {
    assert.equal(classify(code, "약국 > 카페"), type);
  }
});
test("상세 분류에서 정류장, 주민센터 등을 구분하고 미분류는 직접 선택한다", () => {
  assert.equal(classify("", "교통,수송 > 버스정류장"), "travel");
  assert.equal(classify("", "관공서 > 행정복지센터"), "office");
  assert.equal(classify("", "의료 > 병원"), "health");
  assert.equal(classify("", "음식점 > 제과점"), "food");
  assert.equal(classify("", "공원"), undefined);
});
test("경도와 위도, 도로명 주소, 거리 변환 및 잘못된 좌표 제외", () => {
  const row = {
    id: "1",
    place_name: "솔빛의원",
    category_group_code: "HP8",
    road_address_name: "솔빛로",
    address_name: "도담동",
    x: "127",
    y: "37.5",
    distance: "1050",
  };
  assert.deepEqual(fromKakao(row), {
    id: "1",
    name: "솔빛의원",
    address: "솔빛로",
    lat: 37.5,
    lng: 127,
    distance: 1050,
    type: "health",
  });
  assert.equal(fromKakao({ ...row, y: "127" }), undefined);
  assert.equal(fromKakao({ ...row, x: "" }), undefined);
  assert.equal(
    fromKakao({ ...row, road_address_name: "", distance: "" }).distance,
    undefined,
  );
  assert.equal(distanceText(850), "850m");
  assert.equal(distanceText(1050), "1.1km");
});
test("가상 장소는 이름과 주소로 검색한다", () => {
  assert.equal(searchExamples(" 햇살 카페 ")[0].id, "cafe");
  assert.equal(searchExamples("중앙로")[0].type, "office");
  assert.equal(searchExamples("없는장소").length, 0);
});
