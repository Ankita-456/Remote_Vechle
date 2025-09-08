const mongoose = require("mongoose");
const config = require("./config")
const connectDB = async () => {
  try {
    
    await mongoose.connect(config.MONGO_URI);
    console.log("Connected to mongo!!!");
  } catch (err) {
    console.log("Could not connect to MongoDB", err);
  }
};

module.exports = connectDB;
