const { exec } = require("child_process");
const TESSERACT_PATH = `"C:/Program Files/Tesseract-OCR/tesseract.exe"`;

function extractVinFromImage(imagePath) {
  return new Promise((resolve, reject) => {
    const command = `${TESSERACT_PATH} "${imagePath}" stdout -l eng --oem 1 --psm 3 -c tessedit_char_whitelist=ABCDEFGHJKLMNPRSTUVWXYZ0123456789`;
    console.log("Running OCR command:", command);

    exec(command, (err, stdout) => {
      if (err) {
        console.error("OCR error:", err);
        return reject(err);
      }

      // Remove spaces/newlines
      const text = stdout.replace(/\s+/g, "").trim();

      // Match first 17-character VIN
      const vinMatch = text.match(/[A-HJ-NPR-Z0-9]{17}/); // Standard VIN characters
      if (vinMatch) {
        resolve(vinMatch[0].toUpperCase());
      } else {
        resolve(null); // 17-character VIN not found
      }
    });
  });
}

module.exports = { extractVinFromImage };
