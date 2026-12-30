export const common: Card[] = [
  { id: "yes", image: "1f44d.webp", label: "네" },
  { id: "no", image: "1f645.webp", label: "아니요" },
  { id: "help", image: "1f64b.webp", label: "도와주세요" },
  { id: "stop", image: "270b.webp", label: "그만해 주세요" },
];
export type Card = { id: string; image: string; label: string };
export const categories = [
  {
    name: "기본 표현",
    id: "basic",
    cards: [
      { id: "water-please", image: "water.svg", label: "물 주세요" },
      { id: "hungry", image: "1f35a.webp", label: "배고파요" },
      { id: "toilet", image: "1f6bd.webp", label: "화장실" },
      { id: "rest", image: "1f6cf.webp", label: "쉬고 싶어요" },
      { id: "sick", image: "1f912.webp", label: "아파요" },
      { id: "thanks", image: "1f64f.webp", label: "감사합니다" },
      { id: "wait", image: "23f3.webp", label: "기다려 주세요" },
      { id: "repeat", image: "1f501.webp", label: "다시 해 주세요" },
      { id: "unsure", image: "1f937.webp", label: "모르겠어요" },
      { id: "okay", image: "1f44c.webp", label: "괜찮아요" },
      { id: "cold", image: "1f976.webp", label: "추워요" },
      { id: "hot", image: "1f975.webp", label: "더워요" },
    ],
  },
  {
    name: "병원·약국",
    id: "health",
    cards: [
      { id: "medicine", image: "1f48a.webp", label: "약이 필요해요" },
      { id: "headache", image: "1f915.webp", label: "머리가 아파요" },
      { id: "nausea", image: "1f922.webp", label: "속이 안 좋아요" },
      { id: "doctor", image: "1fa7a.webp", label: "진료받고 싶어요" },
      { id: "fever", image: "1f321.webp", label: "열이 나요" },
      { id: "dizzy", image: "1f635-200d-1f4ab.webp", label: "어지러워요" },
      { id: "runny", image: "1f927.webp", label: "콧물이 나요" },
      { id: "tooth", image: "1f9b7.webp", label: "이가 아파요" },
      { id: "ear", image: "1f442.webp", label: "귀가 아파요" },
      { id: "eye", image: "1f441.webp", label: "눈이 아파요" },
      { id: "leg", image: "1f9b5.webp", label: "다리가 아파요" },
      { id: "ambulance", image: "1f691.webp", label: "구급차 불러 주세요" },
    ],
  },
  {
    name: "식당·카페",
    id: "food",
    cards: [
      { id: "water", image: "water.svg", label: "물" },
      { id: "please", image: "1faf4.webp", label: "주세요" },
      { id: "takeout", image: "1f961.webp", label: "포장해 주세요" },
      { id: "pay", image: "1f4b3.webp", label: "계산할게요" },
      { id: "rice", image: "1f35a.webp", label: "밥" },
      { id: "coffee", image: "2615.webp", label: "커피" },
      { id: "juice", image: "1f9c3.webp", label: "주스" },
      { id: "ice", image: "1f9ca.webp", label: "얼음" },
      { id: "spoon", image: "1f944.webp", label: "숟가락" },
      { id: "chopsticks", image: "1f962.webp", label: "젓가락" },
      { id: "fork", image: "1f374.webp", label: "포크와 나이프" },
      { id: "napkins", image: "1f9fb.webp", label: "휴지" },
    ],
  },
  {
    name: "대중교통",
    id: "travel",
    cards: [
      { id: "get-off", image: "1f68f.webp", label: "여기서 내려요" },
      { id: "bus", image: "1f68c.webp", label: "버스" },
      { id: "subway", image: "1f687.webp", label: "지하철" },
      { id: "seat", image: "1f4ba.webp", label: "앉고 싶어요" },
      { id: "taxi", image: "1f695.webp", label: "택시" },
      { id: "train", image: "1f686.webp", label: "기차" },
      { id: "ticket", image: "1f3ab.webp", label: "표를 사고 싶어요" },
      { id: "map", image: "1f5fa.webp", label: "지도를 보여 주세요" },
      { id: "lift", image: "1f6d7.webp", label: "엘리베이터" },
      { id: "wheelchair", image: "1f9bd.webp", label: "휠체어" },
      { id: "bag", image: "1f9f3.webp", label: "짐이 있어요" },
      { id: "time", image: "1f552.webp", label: "언제 도착해요?" },
    ],
  },
  {
    name: "공공기관",
    id: "office",
    cards: [
      { id: "document", image: "1f4c4.webp", label: "서류가 필요해요" },
      { id: "apply", image: "1f4dd.webp", label: "신청하고 싶어요" },
      { id: "id", image: "1faaa.webp", label: "신분증" },
      { id: "directions", image: "1f9ed.webp", label: "길을 알려 주세요" },
      { id: "pen", image: "1f58a.webp", label: "펜이 필요해요" },
      { id: "print", image: "1f5a8.webp", label: "인쇄해 주세요" },
      { id: "phone", image: "1f4de.webp", label: "전화하고 싶어요" },
      { id: "post", image: "2709.webp", label: "우편으로 보내 주세요" },
      { id: "office", image: "1f3e2.webp", label: "민원실" },
      { id: "calendar", image: "1f4c5.webp", label: "날짜를 알려 주세요" },
      { id: "money", image: "1f4b5.webp", label: "비용이 얼마예요?" },
      { id: "write", image: "270d.webp", label: "써 주세요" },
    ],
  },
] as const satisfies readonly {
  name: string;
  id: string;
  cards: readonly Card[];
}[];
export type Category = (typeof categories)[number]["id"] | "favorites";
export const catalog: Card[] = [
  ...common,
  ...categories.flatMap<Card>((group) => group.cards),
];

export type BoardData = {
  common: readonly Card[];
  categories: readonly {
    id: Exclude<Category, "favorites">;
    name: string;
    cards: readonly Card[];
  }[];
};
export const bundled: BoardData = { common, categories };

export function expressions(
  category: Category,
  favorites: string[],
  data: BoardData = bundled,
): readonly Card[] {
  if (category === "favorites") {
    const available = new Map(
      data.categories.flatMap((g) => g.cards).map((card) => [card.id, card]),
    );
    return favorites.flatMap((id) => available.get(id) ?? []);
  }
  return data.categories.find((group) => group.id === category)!.cards;
}
