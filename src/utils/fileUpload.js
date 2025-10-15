const multer = require("multer");
const fs = require("fs");
const path = require("path")

const createMulterUpload = (folderName) => {
  // Ensure upload folder exists
  const uploadPath = path.join(__dirname, `../uploads/${folderName}`);
  if (!fs.existsSync(uploadPath)) {
    fs.mkdirSync(uploadPath, { recursive: true });
  }

  const storage = multer.diskStorage({
    destination: function (req, file, cb) {
      cb(null, uploadPath);
    },
    filename: function (req, file, cb) {
      cb(null, file.fieldname + "_" + Date.now() + "_" + file.originalname);
    },
  });

  return multer({
    storage,
    limits: {
      fileSize: 100 * 1024 * 1024, //10 MB
    },
    fileFilter(req, file, cb) {
      if (!file.originalname.match(/\.(png|jpg|jpeg)$/)) {
        return cb(
          new Error("Please upload document in png, jpg, jpeg file format")
        );
      }
      cb(undefined, true);
    },
  });
};

const userProfileUpload = createMulterUpload("userProfile");
const vehicleImageUpload = createMulterUpload("vehicleImage");
const vinImageUpload = createMulterUpload("vinImage");
const signatureImageUpload = createMulterUpload("signatureImage");
const uploadLogo = createMulterUpload("logoUpload");
const instructionVin = createMulterUpload("vinInstruction");
const imageUpload = createMulterUpload("fileUpload");

module.exports = {
   userProfileUpload,
   vehicleImageUpload,
   vinImageUpload,
   signatureImageUpload,
   uploadLogo,
   instructionVin,
   imageUpload
};
