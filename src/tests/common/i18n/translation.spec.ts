import { Language, setLanguage, t } from "@/common/i18n/index.js";

describe("common/i18n/translation_table", () => {
  afterEach(() => {
    setLanguage(Language.JA);
  });

  it("can switch from JA to EN and back to JA without mutating the source JA dictionary", () => {
    setLanguage(Language.JA);
    const jaTitle = t.tsumeDatabase;
    expect(jaTitle).toBe("詰将棋DB");

    setLanguage(Language.EN);
    expect(t.tsumeDatabase).toBe("Tsume DB");

    setLanguage(Language.JA);
    expect(t.tsumeDatabase).toBe(jaTitle);
  });
});
