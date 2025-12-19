"use strict";
require("dotenv").config();
const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const helmet = require("helmet");
const { MongoClient } = require("mongodb");
const apiRoutes = require("./routes/api.js");
const fccTestingRoutes = require("./routes/fcctesting.js");
const runner = require("./test-runner");

const app = express();

// Middleware
app.use("/public", express.static(process.cwd() + "/public"));
app.use(cors({ origin: "*" }));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Helmet + security headers
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        frameAncestors: ["'self'"], // Only allow iframes from self
      },
    },
  }),
);

// Additional security headers
app.use((req, res, next) => {
  res.setHeader("X-DNS-Prefetch-Control", "off"); // Disable DNS prefetching
  res.setHeader("Referrer-Policy", "same-origin"); // Referrer only for own pages
  next();
});

// Front-end routes
app
  .route("/b/:board/")
  .get((req, res) => res.sendFile(process.cwd() + "/views/board.html"));
app
  .route("/b/:board/:threadid")
  .get((req, res) => res.sendFile(process.cwd() + "/views/thread.html"));
app
  .route("/")
  .get((req, res) => res.sendFile(process.cwd() + "/views/index.html"));

// FCC Testing routes
fccTestingRoutes(app);

// MongoDB connection
(async function () {
  try {
    const client = await MongoClient.connect(process.env.DB); // Must be valid URI in .env
    const db = client.db();

    // API routes
    apiRoutes(app, db);

    // 404 middleware
    app.use((req, res, next) => {
      res.status(404).type("text").send("Not Found");
    });

    // Start server and tests
    const listener = app.listen(process.env.PORT || 3000, () => {
      console.log("Your app is listening on port " + listener.address().port);
      if (process.env.NODE_ENV === "test") {
        console.log("Running Tests...");
        setTimeout(() => {
          try {
            runner.run();
          } catch (e) {
            console.error("Tests are not valid:", e);
          }
        }, 1500);
      }
    });

    module.exports = listener; // Export listener for chai-http tests
  } catch (err) {
    console.error("Database connection failed:", err);
  }
})();
