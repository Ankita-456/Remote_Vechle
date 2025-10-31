 const CONST_KEY = require('../utils/constantKey');

const isJson = (str) => {
  try {
    JSON.parse(str);
    return true;
  } catch (error) {
    return false;
  }
}

const getSuccessMessages = async (req) => {
  console.log("========== getSuccessMessages called ==========");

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

    console.log("success message file:", Object.keys(success_message.SUCCESS));
    return success_message;
  } catch (error) {
    console.error("Error in getSuccessMessages:", error);
    const fallback = require("../helpers/success_messages_english");
    return fallback;
  }
};

const getErrorMessages = async (req) => {
  console.log("========== getErrorMessages called ==========");

  try {
    let error_message = require("../helpers/error_messages_english");
    const user = req.insurance_admin || req.user;
    const userLanguage = user?.language || "en";

    console.log("=======User Language=========", userLanguage);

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

    console.log("error message file:", Object.keys(error_message.ERROR));
    return error_message;
  } catch (error) {
    console.error("Error in getErrorMessages:", error);
    const fallback = require("../helpers/error_messages_english");
    return fallback;
  }
};

module.exports = {
  isJson,
  getSuccessMessages,
  getErrorMessages
};