const express = require("express");
const morgan = require("morgan");
const connectDB = require("./config/db");
const appointmentsRoutes = require("./routes/appointments");
const usersRoutes = require("./routes/users");
const teachersRoutes = require("./routes/teachers");
const studentsRoutes = require("./routes/students");

const app = express();
const port = process.env.PORT || 9291;



const { notFound, errorHandler } = require("./middlewares/errorMiddleware.js");

if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

//this will allow to accept json data in the body.
app.use(express.json());

app.use((req, res, next) => {
  const allowedOrigins = [`${process.env.REACT_APP_FRONTEND_URL}`];

  const origin = req.headers.origin;
  if (allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }

  res.setHeader(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept, Authorization, X-Institution-Slug"
  );
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PATCH, PUT, DELETE, OPTIONS"
  );

  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

app.use("/api/platform", require("./routes/platform"));
app.use("/api", require("./services/tenantRegistry").resolveTenant);
app.use("/api/settings", require("./routes/settings"));
app.use("/api/reports", require("./routes/reports"));
app.use("/api/notifications", require("./routes/notifications"));
app.use("/api/users", usersRoutes);
app.use("/api/appointments", appointmentsRoutes);
app.use("/api/teachers", teachersRoutes);
app.use("/api/students", studentsRoutes);

app.get("/", async function (req, res) {
  res.send("GET request to homepage");
});

app.use(notFound, errorHandler);

if (require.main === module) connectDB().then(async () => { await Promise.all([require("./services/tenantContext").initialize(),require("./model/Tenant").init()]); require("./services/emailQueue").startEmailWorker(); app.listen(port, () => console.log(`Now listening on port ${port}`)); }).catch(error=>{console.error("Startup failed",error.message);process.exitCode=1;});
module.exports = app;
