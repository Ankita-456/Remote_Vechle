const express = require("express");
const { registerCustomer } = require("../../../controllers/v1/user/userController");
const userRouter = express.Router();

userRouter.post("/sign-in",registerCustomer);

module.exports = userRouter;