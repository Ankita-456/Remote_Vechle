// const { v2: Translate } = require("@google-cloud/translate");
// const path = require("path");
const CONST_KEY = require("../utils/constantKey");
// const dotenv = require("dotenv");
// dotenv.config();

// Use env to locate the service key JSON
// const credentialsPath = path.resolve(process.env.GOOGLE_CREDENTIALS_PATH || "");
// const projectId = process.env.GOOGLE_PROJECT_ID;

// const translate = new Translate.Translate({
//   projectId,
//   keyFilename: credentialsPath,
// });

const isJson = (str) => {
  try {
    JSON.parse(str);
    return true;
  } catch (error) {
    return false;
  }
}

const getSuccessMessages = async (req) => {
  try {
    let success_message = require("../helpers/success_messages_english");
    const user = req.insurance_admin || req.user;
    const userLanguage = user?.language || "en";

    console.log("User Language:", userLanguage);

    switch (userLanguage.toLowerCase()) {
      case CONST_KEY.TENANT_LANGUAGE.GREEK:
      case "gr":
        success_message = require("../helpers/success_messages_greek");
        break;
      case CONST_KEY.TENANT_LANGUAGE.RUSSIAN:
      case "ru":
        success_message = require("../helpers/success_messages_russian");
        break;
      case CONST_KEY.TENANT_LANGUAGE.HIBRU:
      case "he":
        success_message = require("../helpers/success_messages_hibru");
        break;
      default:
        success_message = require("../helpers/success_messages_english");
    }

    return success_message;
  } catch (error) {
    const fallback = require("../helpers/success_messages_english");
    return fallback;
  }
};

const getErrorMessages = async (req) => {

  try {
    let error_message = require("../helpers/error_messages_english");
    const user = req.insurance_admin || req.user;
    const userLanguage = user?.language || "en";


    switch (userLanguage.toLowerCase()) {
      case CONST_KEY.TENANT_LANGUAGE.GREEK:
      case "gr":
        error_message = require("../helpers/error_messages_greek");
        break;
      case CONST_KEY.TENANT_LANGUAGE.RUSSIAN:
      case "ru":
        error_message = require("../helpers/error_messages_russian");
        break;
      case CONST_KEY.TENANT_LANGUAGE.HIBRU:
      case "he":
        error_message = require("../helpers/error_messages_hibru");
        break;
      default:
        error_message = require("../helpers/error_messages_english");
    }

    return error_message;
  } catch (error) {
    const fallback = require("../helpers/error_messages_english");
    return fallback;
  }
};


// Russian and Greek phonetic conversion maps
// const ruMap = {
//   A: 'А', a: 'а', B: 'Б', b: 'б', V: 'В', v: 'в', G: 'Г', g: 'г',
//   D: 'Д', d: 'д', E: 'Е', e: 'е', Z: 'З', z: 'з', I: 'И', i: 'и',
//   K: 'К', k: 'к', L: 'Л', l: 'л', M: 'М', m: 'м', N: 'Н', n: 'н',
//   O: 'О', o: 'о', P: 'П', p: 'п', R: 'Р', r: 'р', S: 'С', s: 'с',
//   T: 'Т', t: 'т', U: 'У', u: 'у', F: 'Ф', f: 'ф', H: 'Х', h: 'х',
//   C: 'Ц', c: 'ц', ' ': ' '
// };

// const grMap = {
//   A: 'Α', B: 'Β', C: 'Σ', D: 'Δ', E: 'Ε', F: 'Φ', G: 'Γ', H: 'Η',
//   I: 'Ι', J: 'Ξ', K: 'Κ', L: 'Λ', M: 'Μ', N: 'Ν', O: 'Ο', P: 'Π',
//   Q: 'Θ', R: 'Ρ', S: 'Σ', T: 'Τ', U: 'Υ', V: 'Β', W: 'Ω', X: 'Χ',
//   Y: 'Υ', Z: 'Ζ', a: 'α', b: 'β', c: 'σ', d: 'δ', e: 'ε', f: 'φ',
//   g: 'γ', h: 'η', i: 'ι', j: 'ξ', k: 'κ', l: 'λ', m: 'μ', n: 'ν',
//   o: 'ο', p: 'π', q: 'θ', r: 'ρ', s: 'σ', t: 'τ', u: 'υ', v: 'β',
//   w: 'ω', x: 'χ', y: 'υ', z: 'ζ', ' ': ' '
// };

// // Convert a string using a map
// const convertString = (text, map) => {
//   return text.split('').map(c => map[c] || c).join('');
// };

// const convertOnlyMultilingual = (name, languages = ['en', 'ru', 'gr']) => {
//   const converted = {};
//   for (const lang of languages) {
//     switch (lang) {
//       case 'en':
//         converted[lang] = name;
//         break;
//       case 'ru':
//         converted[lang] = convertString(name, ruMap);
//         break;
//       case 'gr':
//         converted[lang] = convertString(name, grMap);
//         break;
//       default:
//         converted[lang] = name;
//     }
//   }
//   return converted;
// };

// //translate
// const translateMultilingual = async (
//   data,
//   multilingualFields = [],
//   defaultLanguages = ["en", "ru", "gr"]
// ) => {
//   const converted = {};
//   const langMap = { en: "en", ru: "ru", gr: "el" }; // Greek is 'el'

//   for (const key of multilingualFields) {
//     const value = data[key];
//     if (!value) continue;

//     const translations = {};
//     for (const lang of defaultLanguages) {
//       try {
//         if (lang === "en") {
//           translations[lang] = value;
//         } else {
//           const [translated] = await translate.translate(value, langMap[lang]);
//           translations[lang] = translated;
//         }
//       } catch (err) {
//         console.error(`Translation error for ${key} (${lang}):`, err.message);
//         translations[lang] = value;
//       }
//     }
//     converted[key] = translations;
//   }
//   return converted;
// };

module.exports = {
  isJson,
  getSuccessMessages,
  getErrorMessages,
  // convertOnlyMultilingual,
  // translateMultilingual
};