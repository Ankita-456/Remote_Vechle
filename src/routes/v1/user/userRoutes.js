const express = require("express");
const { registerCustomer,acceptedTerms, loginCustomer } = require("../../../controllers/v1/user/userController");
const userRouter = express.Router();

userRouter.post("/sign-in", registerCustomer);
userRouter.post("/login", loginCustomer);
userRouter.post("/accept-terms", acceptedTerms);

module.exports = userRouter;