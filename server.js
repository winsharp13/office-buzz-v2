const express = require('express');
const bodyParser = require('body-parser');
const admin = require('firebase-admin');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(bodyParser.json());
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

// Firebase Admin
const serviceAccount = JSON.parse(process.env.FIREBASE_KEY);
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

// ---------------- TOKEN DB ----------------
let tokensDB = {};

// Save token
app.post('/save-token', (req, res) => {
  const { name, token } = req.body;
  if (!name || !token) return res.send("Missing data");

  tokensDB[name] = token;
  console.log("Saved:", name);
  res.send("Token saved");
});

// Get all
app.get('/all-tokens', (req, res) => {
  res.json(tokensDB);
});

// ---------------- BUZZ ----------------
let activeTokens = [];
let buzzInterval = null;

app.post('/call', (req, res) => {
  const token = req.body.token;
  if (!token) return res.send("No token");

  if (!activeTokens.includes(token)) activeTokens.push(token);

  if (!buzzInterval) {
    buzzInterval = setInterval(() => {
      activeTokens.forEach(sendBuzz);
    }, 5000);
  }

  sendBuzz(token);
  res.send("Buzz started");
});

app.post('/stop', (req, res) => {
  activeTokens = [];
  clearInterval(buzzInterval);
  buzzInterval = null;
  res.send("Stopped");
});

function sendBuzz(token) {
  admin.messaging().send({
    notification: {
      title: "Boss Calling 📞",
      body: "Go to cabin immediately"
    },
    token
  }).catch(console.log);
}

// ---------------- MESSAGE ----------------
app.post('/message', (req, res) => {
  const { token, body } = req.body;

  admin.messaging().send({
    notification: {
      title: "Message from Boss",
      body
    },
    token
  })
  .then(() => res.send("Sent"))
  .catch(() => res.send("Error"));
});

const PORT = 3000;
app.listen(PORT, () => console.log("Running on http://localhost:3000"));