const express = require("express");
const router = express.Router();
const {
    vinImageUpload,
    signatureImageUpload,
} = require("../../../utils/fileUpload");
const { uploadVINDetails, uploadVINDecoder, uploadAllVehicleImages, submitSignatureImage } = require("../../../controllers/v1/user/customer_assessment_details");

//-------------------------------------- Customer-Assessment details----------------------------//

// router.post("/upload-vin/:assessmentId", vinImageUpload.single('vin_photo_url'), uploadVINDetails);
router.post("/upload-detect/:assessmentId", vinImageUpload.single("vin_photo_url"), uploadVINDetails);
router.post("/upload-decoder/:assessmentId", uploadVINDecoder)
router.post(
    "/upload-photo/:assessmentId",
    vinImageUpload.fields([
        { name: 'odo_image', maxCount: 1 },
        { name: 'front_image', maxCount: 1 },
        { name: 'rear_image', maxCount: 1 },
        { name: 'front_left_image', maxCount: 1 },
        { name: 'rear_left_image', maxCount: 1 },
        { name: 'front_right_image', maxCount: 1 },
        { name: 'rear_right_image', maxCount: 1 }
    ]),
    uploadAllVehicleImages
);
router.post("/signature/:assessmentId", signatureImageUpload.single('signature_image'), submitSignatureImage);
module.exports = router;