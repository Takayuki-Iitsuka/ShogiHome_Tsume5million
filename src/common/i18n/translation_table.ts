import { Language } from "./languages.js";
import { en } from "./locales/en.js";
import { ja } from "./locales/ja.js";
import { Texts } from "./text_template.js";

// 元辞書オブジェクト（ja）自体を破壊しないよう、シャローコピーをエクスポートする。
export const t: Texts = { ...ja };

function getTranslationTable(language: Language): Texts {
  switch (language) {
    case Language.JA:
      return ja;
    case Language.EN:
      return en;
    default:
      return ja;
  }
}

export function setLanguage(lang: Language) {
  Object.assign(t, getTranslationTable(lang));
}
