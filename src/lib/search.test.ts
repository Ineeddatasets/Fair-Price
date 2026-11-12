import { describe, expect, it } from "vitest";
import { normalize, searchList } from "./search";

const cats = [
  { name: "Aircon cleaning", aliases: ["ac cleaning", "에어컨 청소", "エアコン清掃", "空调清洗"], group: "Home services" },
  { name: "Haircut, barbershop", aliases: ["gupit", "barber"], group: "Personal care" },
  { name: "Jeepney, minimum fare", aliases: ["jeep", "ジプニー初乗り運賃"], group: "Transport" },
];

describe("search", () => {
  it("matches English and Tagalog keywords", () => {
    expect(searchList("aircon", cats)[0].name).toBe("Aircon cleaning");
    expect(searchList("gupit", cats)[0].name).toBe("Haircut, barbershop");
  });

  it("matches Korean, Japanese and Chinese", () => {
    expect(searchList("에어컨", cats)[0].name).toBe("Aircon cleaning");
    expect(searchList("エアコン", cats)[0].name).toBe("Aircon cleaning");
    expect(searchList("空调", cats)[0].name).toBe("Aircon cleaning");
    expect(searchList("ジプニー", cats)[0].name).toBe("Jeepney, minimum fare");
  });

  it("finds a name inside a whole sentence", () => {
    expect(searchList("エアコン清掃は2000ペソで高い？", cats)[0].name).toBe("Aircon cleaning");
    expect(searchList("空调清洗多少钱？", cats)[0].name).toBe("Aircon cleaning");
    expect(searchList("how much is aircon cleaning", cats)[0].name).toBe("Aircon cleaning");
  });

  it("does not match short aliases inside unrelated words", () => {
    expect(searchList("tell them", [{ name: "Pants hemming", aliases: ["hem"], group: "Repairs" }])).toHaveLength(0);
  });

  it("ignores accents and punctuation", () => {
    expect(normalize("Limpieza, ¡aire!")).toBe("limpieza aire");
  });
});
