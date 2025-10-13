const express = require("express");
const path = require("path");
const helmet = require('helmet');
const xss = require('xss-clean');
require("dotenv").config();
const cors = require("cors");
const app = express();
const superAdminRoute = require("./routes/v1/super_admin/superAdminRoute");
const insuranceAdminRoute = require("./routes/v1/insurance_admin/insuranceAdminRoute");
const userRoute = require("./routes/v1/user/userRoutes");
const config = require("../src/config/config");
const connectDB = require("../src/config/dbConfig");
const runInitialDBScript = require("./utils/initials");
const { errorHandler, errorConverter } = require("./utils/errorHandler");

connectDB();
runInitialDBScript();
app.use(helmet.crossOriginResourcePolicy({ policy: "cross-origin" }));

app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'uploads')));
//app.use('/uploads', express.static(path.join(__dirname, 'upload')));

// sanitize request data
app.use(xss());

// app.use(cors());
// // app.use(cors({ origin: 'http://localhost:3000' })); 
// app.options('*', cors());

app.use(cors({
  origin: "http://localhost:3000",
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true
}));
app.options('*', cors());


app.use("/v1/superAdmin", superAdminRoute);
app.use("/v1/insuranceAdmin", insuranceAdminRoute);
app.use("/v1/user", userRoute);

app.use(errorConverter);
app.use(errorHandler);

app.listen(config.PORT, "0.0.0.0", () => {
  console.log(`app is live at ${config.PORT}`);
});

module.exports = app;
