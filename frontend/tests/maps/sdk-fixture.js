// Offline contract fixture for the subset of Maps JS SDK used in this view.
class LatLng {
  constructor(lat, lng) {
    this.lat = lat;
    this.lng = lng;
  }
}
class FakeMap {
  constructor(node, { center }) {
    this.node = node;
    this.center = center;
  }
  getCenter() {
    return this.center;
  }
  setCenter(value) {
    this.center = value;
  }
  setLevel() {}
  setBounds() {}
  relayout() {}
}
class CustomOverlay {
  constructor({ map, content }) {
    this.element = content;
    map.node.append(content);
  }
  setMap(value) {
    if (!value) this.element.remove();
  }
}
const example = {
  id: "a",
  place_name: "테스트의원",
  x: "126.98",
  y: "37.57",
  distance: "320",
  category_group_code: "HP8",
};
class Places {
  categorySearch(code, callback, { location, radius, sort }) {
    if (radius !== 1500 || sort !== "distance") throw Error("invalid search");
    if (code === "HP8")
      callback(
        [
          {
            ...example,
            place_name: location.lat === 35.1 ? "주변의원" : "테스트의원",
          },
        ],
        "OK",
      );
    else if (code === "CE7")
      callback(
        [
          {
            ...example,
            id: "b",
            place_name: "테스트카페",
            distance: "85",
            category_group_code: "CE7",
          },
        ],
        "OK",
      );
    else callback([], "ZERO_RESULT");
  }
  keywordSearch(text, callback) {
    if (text === "버스정류장") return callback([], "ZERO_RESULT");
    if (text === "검색오류") return callback([], "ERROR");
    if (text === "느린검색") {
      window.releaseLateResult = () => callback([example], "OK");
      return;
    }
    callback(
      [
        {
          ...example,
          id: "c",
          place_name: text,
          category_group_code: "SW8",
          distance: "",
        },
      ],
      "OK",
    );
  }
}
window.kakao = {
  maps: {
    load: (callback) => callback(),
    Map: FakeMap,
    LatLng,
    LatLngBounds: class {
      extend() {}
    },
    CustomOverlay,
    services: {
      Places,
      SortBy: { DISTANCE: "distance" },
      Status: { ZERO_RESULT: "ZERO_RESULT", OK: "OK" },
    },
  },
};
