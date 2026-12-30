export const groups = [
  [
    { id: "1f44d", label: "네" },
    { id: "1f645", label: "아니요" },
    { id: "1f64b", label: "도와주세요" },
    { id: "1f64f", label: "감사합니다" },
    { id: "water", label: "물 주세요" },
    { id: "1f35a", label: "배고파요" },
    { id: "1f6bd", label: "화장실" },
    { id: "1f6cf", label: "쉬고 싶어요" },
    { id: "1f912", label: "아파요" },
    { id: "270b", label: "그만해 주세요" },
    { id: "23f3", label: "기다려 주세요" },
    { id: "1f501", label: "다시 해주세요" },
  ],
  [
    { id: "1f48a", label: "약이 필요해요" },
    { id: "1f915", label: "머리가 아파요" },
    { id: "1f922", label: "속이 안 좋아요" },
    { id: "1fa7a", label: "진료받고 싶어요" },
  ],
  [
    { id: "water", label: "물" },
    { id: "1f374", label: "주세요" },
    { id: "1f961", label: "포장해 주세요" },
    { id: "1f4b3", label: "계산할게요" },
  ],
  [
    { id: "1f68f", label: "여기서 내려요" },
    { id: "1f68c", label: "버스" },
    { id: "1f687", label: "지하철" },
    { id: "1f4ba", label: "앉고 싶어요" },
  ],
  [
    { id: "1f4c4", label: "서류가 필요해요" },
    { id: "1f4dd", label: "신청하고 싶어요" },
    { id: "1faaa", label: "신분증" },
    { id: "1f9ed", label: "길을 알려주세요" },
  ],
];
export type Card = (typeof groups)[number][number];
