const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const SESSION_SECRET = process.env.SESSION_SECRET;
const DATA_FILE = path.join(__dirname, "data", "applications.json");

if (!ADMIN_PASSWORD || !SESSION_SECRET) {
  console.error("Configure ADMIN_PASSWORD et SESSION_SECRET avant de démarrer.");
  process.exit(1);
}

fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, "[]", { mode: 0o600 });

function readApplications() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, "utf8")); }
  catch { return []; }
}
function writeApplications(items) {
  const temp = DATA_FILE + ".tmp";
  fs.writeFileSync(temp, JSON.stringify(items, null, 2), { mode: 0o600 });
  fs.renameSync(temp, DATA_FILE);
}
function clean(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
function isAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) return next();
  return res.status(401).json({ error: "Connexion administrateur requise." });
}

app.use(helmet());
app.use(express.json({ limit: "20kb" }));
app.use(session({
  name: "moderator.sid",
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    maxAge: 2 * 60 * 60 * 1000
  }
}));

app.use("/api/login", rateLimit({ windowMs: 15 * 60 * 1000, limit: 8 }));
app.use("/api/applications", rateLimit({ windowMs: 60 * 60 * 1000, limit: 5 }));

app.post("/api/applications", (req, res) => {
  const pseudo = clean(req.body.pseudo, 40);
  const discord = clean(req.body.discord, 60);
  const motivation = clean(req.body.motivation, 1500);
  const experience = clean(req.body.experience, 1000);
  const availability = clean(req.body.availability, 300);

  if (!pseudo || !motivation || !availability) {
    return res.status(400).json({ error: "Remplis le pseudo, la motivation et les disponibilités." });
  }
  const items = readApplications();
  items.unshift({
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
    pseudo, discord, motivation, experience, availability,
    status: "En attente"
  });
  writeApplications(items);
  res.status(201).json({ message: "Demande envoyée. Merci !" });
});

app.post("/api/login", (req, res) => {
  const password = clean(req.body.password, 200);
  const a = Buffer.from(password);
  const b = Buffer.from(ADMIN_PASSWORD);
  const valid = a.length === b.length && crypto.timingSafeEqual(a, b);
  if (!valid) return res.status(401).json({ error: "Mot de passe incorrect." });
  req.session.regenerate(err => {
    if (err) return res.status(500).json({ error: "Erreur de connexion." });
    req.session.isAdmin = true;
    res.json({ message: "Connecté." });
  });
});

app.post("/api/logout", isAdmin, (req, res) => {
  req.session.destroy(() => res.json({ message: "Déconnecté." }));
});

app.get("/api/me", (req, res) => {
  res.json({ isAdmin: !!(req.session && req.session.isAdmin) });
});

app.get("/api/applications", isAdmin, (req, res) => {
  res.json(readApplications());
});

app.patch("/api/applications/:id", isAdmin, (req, res) => {
  const status = clean(req.body.status, 30);
  if (!["En attente", "Acceptée", "Refusée"].includes(status)) {
    return res.status(400).json({ error: "Statut invalide." });
  }
  const items = readApplications();
  const item = items.find(x => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: "Demande introuvable." });
  item.status = status;
  writeApplications(items);
  res.json({ message: "Statut mis à jour." });
});

app.delete("/api/applications/:id", isAdmin, (req, res) => {
  const items = readApplications();
  const next = items.filter(x => x.id !== req.params.id);
  if (next.length === items.length) return res.status(404).json({ error: "Demande introuvable." });
  writeApplications(next);
  res.json({ message: "Demande supprimée." });
});

app.use(express.static(path.join(__dirname, "public")));
app.get("/admin.html", (req, res) => res.sendFile(path.join(__dirname, "public", "admin.html")));

app.listen(PORT, () => console.log(`Site prêt : http://localhost:${PORT}`));
