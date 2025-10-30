const express = require("express");
const router = express.Router();
const {
    vinImageUpload,
    signatureImageUpload,
    vehicleImageUpload,
} = require("../../../utils/fileUpload");
const {
    instructionVin
} = require("../../../utils/fileUpload");
const { acceptTerms, uploadVINDetails, uploadVINDecoder, uploadAllVehicleImages, submitSignatureImage, updatePreferredLanguage, createVinInstruction, getVinInstructions, getTermsAndConditions, updatePermissions, submitReview, detectVehicleDamage, getAssessmentById, getCustomerList, uploadAllVehicleImagesAndDetectDamage, uploadAndDecodeVIN } = require("../../../controllers/v1/user/customer_assessment_details");

//-------------------------------------- Customer-Assessment details----------------------------//

// router.post("/upload-vin/:assessmentId", vinImageUpload.single('vin_photo_url'), uploadVINDetails);
router.post("/upload-detect/:assessmentId", vinImageUpload.single("vin_photo_url"), uploadVINDetails);
router.put("/decoder/:assessmentId", uploadVINDecoder);
router.post(
    "/upload-photo/:assessmentId",
    vehicleImageUpload.fields([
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
router.put("/damage-images/:assessmentId", detectVehicleDamage);
router.post("/signature/:assessmentId", signatureImageUpload.single('signature_image'), submitSignatureImage);
router.put("/update-language/:assessmentId", updatePreferredLanguage);
router.put("/terms-condition/:assessmentId", acceptTerms);
router.get("/fetch-terms", getTermsAndConditions);
router.put('/vin-instruction/:assessmentId', instructionVin.array('images', 5), createVinInstruction);
router.get("/vin-instruction", getVinInstructions);
router.post("/update-permission/:assessmentId", updatePermissions);
router.post("/review-submit/:assessmentId", submitReview);
router.get("/customer_detail/:assessmentId", getAssessmentById);

router.put(
    "/upload-photo-damage/:assessmentId",
    vehicleImageUpload.fields([
        { name: 'odo_image', maxCount: 1 },
        { name: 'front_image', maxCount: 1 },
        { name: 'rear_image', maxCount: 1 },
        { name: 'front_left_image', maxCount: 1 },
        { name: 'rear_left_image', maxCount: 1 },
        { name: 'front_right_image', maxCount: 1 },
        { name: 'rear_right_image', maxCount: 1 }
    ]),
    uploadAllVehicleImagesAndDetectDamage
);
router.put("/uploadDetect/:assessmentId", vinImageUpload.single("vin_photo_url"), uploadAndDecodeVIN);

module.exports = router;