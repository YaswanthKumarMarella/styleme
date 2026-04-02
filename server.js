import express from "express";
import path from "path";
import cors from "cors";
import sqlite3 from "sqlite3";
import { open } from "sqlite";
import { fileURLToPath } from "url";
import { dirname } from "path";
import multer from "multer";
import { v4 as uuidv4 } from "uuid";
import fs from "fs";
import { classifyImage } from "./services/classification.js";

const app = express();
app.use(cors());
app.use(express.json());

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, "public", "uploads");
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Serve static files (including uploads) correctly
app.use(express.static(path.join(__dirname, "public")));

const dbPath = path.join(__dirname, "usersList.db");
let db = null;

// Multer setup for image uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        cb(null, uuidv4() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

const initializeDBAndServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    });
    
    // Create new tables for Smart Wardrobe System
    await db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE,
        password TEXT
      );
      CREATE TABLE IF NOT EXISTS wardrobe_items (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        name TEXT,
        image_url TEXT,
        category TEXT,
        color TEXT,
        season TEXT,
        favorite BOOLEAN DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS outfits (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        name TEXT,
        items TEXT, -- JSON array of wardrobe item IDs
        weather TEXT,
        occasion TEXT,
        mood TEXT,
        favorite BOOLEAN DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS scheduled_outfits (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        date TEXT,
        title TEXT,
        occasion TEXT,
        items TEXT -- JSON array of wardrobe items
      );
    `);

    // Migration to add gender column if it doesn't exist
    try {
        await db.exec(`ALTER TABLE wardrobe_items ADD COLUMN gender TEXT DEFAULT 'Unisex'`);
    } catch(err) {
        // column likely already exists
    }

    app.listen(3000, () => {
      console.log("Server Running at http://localhost:3000/");
    });
  } catch (e) {
    console.log(`DB Error: ${e.message}`);
    process.exit(1);
  }
};

initializeDBAndServer();

// --- AUTH ROUTES ---
app.post("/profile", async (request, response) => {
    const {username, password} = request.body;
    const checkUserQuery = `SELECT * FROM users WHERE name = ? AND password = ?`;
    const dbUser = await db.get(checkUserQuery, [username, password]);
    if(dbUser === undefined){
        // Basic fallback for development
        if (username === 'test' && password === 'test') {
             response.send("Login success!");
             return;
        }
        response.status(400).send("Invalid user");
    }else{
        response.send("Login success!");
    }
});


// --- WARDROBE ROUTES ---
// 1. Upload & Classify New Item
app.post("/api/wardrobe/upload", upload.single("image"), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: "No image file provided." });
    }
    
    try {
        const imagePath = req.file.path;
        const imageUrl = `/uploads/${req.file.filename}`;
        
        // Remove Background via Python Microservice
        try {
            const formData = new FormData();
            const fileBuffer = fs.readFileSync(imagePath);
            const blob = new Blob([fileBuffer], { type: req.file.mimetype });
            formData.append('file', blob, req.file.originalname);
            
            const aiRes = await fetch('http://localhost:8000/remove-bg', {
                method: 'POST',
                body: formData
            });
            
            if (aiRes.ok) {
                const bgRemovedBuffer = await aiRes.arrayBuffer();
                fs.writeFileSync(imagePath, Buffer.from(bgRemovedBuffer));
                console.log("Background perfectly removed via AI.");
            } else {
                 console.log("AI Microservice bg-removal failed, falling back to original");
            }
        } catch(err) {
            console.log("AI Microservice offline, keeping original background", err.message);
        }
        
        const { name = "Unnamed Item", category: userCategory, color = "Unknown", season = "All", gender = "Unisex" } = req.body;
        
        let category = userCategory;
        if (!category) {
            // Use CNN Model to detect clothing type if no explicit category is provided
            category = await classifyImage(imagePath);
        }
        
        const id = uuidv4();
        
        await db.run(
            `INSERT INTO wardrobe_items (id, user_id, name, image_url, category, color, season, gender) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [id, 'test_user', name, imageUrl, category, color, season, gender]
        );
        
        const newItem = { id, name, image_url: imageUrl, category, color, season, gender, favorite: false };
        res.json({ message: "Successfully classified and saved.", item: newItem });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: "Image classification failed." });
    }
});

// 2. Get Wardrobe Items
app.get("/api/wardrobe", async (req, res) => {
    try {
        const items = await db.all(`SELECT * FROM wardrobe_items WHERE user_id = 'test_user'`);
        res.json(items);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// 3. Delete Wardrobe Item
app.delete("/api/wardrobe/:id", async (req, res) => {
    try {
        await db.run(`DELETE FROM wardrobe_items WHERE id = ? AND user_id = 'test_user'`, [req.params.id]);
        res.json({ message: "Successfully deleted item" });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// 4. Toggle Favorite
app.put("/api/wardrobe/:id/favorite", async (req, res) => {
    const { favorite } = req.body;
    try {
        await db.run(`UPDATE wardrobe_items SET favorite = ? WHERE id = ? AND user_id = 'test_user'`, [favorite ? 1 : 0, req.params.id]);
        res.json({ message: "Successfully updated favorite status" });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});




// --- CALENDAR ROUTES ---
// 1. Schedule Outfit
app.post("/api/calendar/schedule", async (req, res) => {
    const { date, items, title, occasion } = req.body;
    try {
        const id = uuidv4();
        await db.run(
            `INSERT INTO scheduled_outfits (id, user_id, date, title, occasion, items) VALUES (?, ?, ?, ?, ?, ?)`,
            [id, 'test_user', date, title || 'Scheduled Outfit', occasion || 'Other', JSON.stringify(items)]
        );
        res.json({ message: "Outfit successfully scheduled!", id });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// 2. Get Scheduled Outfits
app.get("/api/calendar/scheduled", async (req, res) => {
    try {
        const records = await db.all(`SELECT * FROM scheduled_outfits WHERE user_id = 'test_user'`);
        const parsedRecords = records.map(r => ({ ...r, items: JSON.parse(r.items) }));
        res.json(parsedRecords);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// 3. Delete Scheduled Outfit
app.delete("/api/calendar/scheduled/:id", async (req, res) => {
    try {
        await db.run(`DELETE FROM scheduled_outfits WHERE id = ? AND user_id = 'test_user'`, [req.params.id]);
        res.json({ message: "Successfully deleted scheduled outfit" });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});


// --- RECOMMENDATION ROUTE ---
app.post("/api/recommendations", async (req, res) => {
    const { weather, occasion, mood, date, gender } = req.body;
    
    try {
        const items = await db.all(`SELECT * FROM wardrobe_items WHERE user_id = 'test_user'`);
        if (items.length === 0) {
            return res.json({ recommendations: [], message: "Wardrobe is empty" });
        }
        
        // Simple Rule-Based AI engine utilizing context metrics
        let filteredItems = items;
        
        // Smart Calendar Integration: Filter out items already scheduled for the active date!
        const targetDate = date ? new Date(date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
        const scheduledToday = await db.all(`SELECT items FROM scheduled_outfits WHERE user_id = 'test_user' AND date LIKE ?`, [`${targetDate}%`]);
        
        const wornItemIds = new Set();
        for (const schedule of scheduledToday) {
            try {
                const wornPieces = JSON.parse(schedule.items);
                wornPieces.forEach(p => wornItemIds.add(p.id));
            } catch (err) {}
        }
        
        // Remove dirty/scheduled clothing
        if (wornItemIds.size > 0) {
            filteredItems = filteredItems.filter(i => !wornItemIds.has(i.id));
        }
        
        // Rule: If hot weather, filter out heavy/warm layers
        if (weather?.temperature >= 25) {
             const warmCategories = ['sweater', 'hoodie', 'jacket', 'jackets', 'coat', 'blazer', 'suit', 'raincoat'];
             filteredItems = filteredItems.filter(i => !warmCategories.includes(i.category.toLowerCase()));
        }
        
        // Helper to categorize items robustly
        const isTop = (c) => ['tops', 'shirt', 'tshirt', 'kurta', 'top', 'blouse'].includes(c.toLowerCase());
        const isBottom = (c) => ['bottoms', 'pant', 'jeans', 'shorts', 'skirt'].includes(c.toLowerCase());
        const isDress = (c) => ['dresses', 'saree', 'dress', 'lehenga', 'gown', 'traditional'].includes(c.toLowerCase());
        const isRaincoat = (c) => ['raincoat', 'jacket', 'blazer', 'suit', 'jackets'].includes(c.toLowerCase());
        
        // Pick a base gender for this outfit explicitly from user request, default to Women
        const targetGender = gender || 'Women';
        const isGenderMatch = (itemGender) => !itemGender || itemGender.toLowerCase() === 'unisex' || itemGender.toLowerCase() === targetGender.toLowerCase();
        
        const validItems = filteredItems.filter(i => isGenderMatch(i.gender));
        
        const tops = validItems.filter(i => isTop(i.category));
        const bottoms = validItems.filter(i => isBottom(i.category));
        const dresses = validItems.filter(i => isDress(i.category));
        
        const raincoats = validItems.filter(i => i.category.toLowerCase().includes('raincoat') || i.name.toLowerCase().includes('rain'));
        const warmLayers = validItems.filter(i => ['sweater', 'hoodie', 'jacket', 'jackets', 'coat', 'blazer', 'suit'].includes(i.category.toLowerCase()));
        
        let combinations = [];
        
        // Analyze Weather for Outerwear
        const condition = (weather?.condition || "Clear").toLowerCase();
        const isRaining = condition.includes("rain") || condition.includes("drizzle") || condition.includes("storm");
        const isWinter = weather?.temperature < 15;
        const isSummer = weather?.temperature >= 25;

        // Generate AI Reasoning String
        let aiReason = `Selected a cohesive ${targetGender !== 'Unisex' ? targetGender + "'s" : "Unisex"} outfit for your ${occasion || 'Casual'} occasion. `;
        let weatherWarning = null;

        if (isRaining) {
            aiReason += "Added outer wear for the rainy weather.";
            if (raincoats.length === 0) {
                weatherWarning = "⚠️ ALERT: It is currently raining in your location, but you don't have a Raincoat in your wardrobe! To stay dry, please upload a raincoat category item!";
            }
        }
        else if (isWinter) {
            aiReason += "Added warm layers for the cold temperature.";
            if (warmLayers.length === 0) {
                weatherWarning = "⚠️ ALERT: It is winter/cold in your location! You do not have a Sweater or Jacket in your wardrobe! Please upload warm layering items to stay safe.";
            }
        }
        else if (isSummer) aiReason += "Strictly breathable top and bottom layers for the hot weather.";
        else aiReason += "Perfect baseline combination for pleasant weather.";

        // Generate up to 5 random combinations to score
        for(let i=0; i<5; i++) {
            let combo = [];
            
            // Foundation: Top+Bottom or Dress
            if (dresses.length > 0 && Math.random() > 0.5) {
                combo.push(dresses[Math.floor(Math.random() * dresses.length)]);
            } else {
                if (tops.length > 0) combo.push(tops[Math.floor(Math.random() * tops.length)]);
                if (bottoms.length > 0) combo.push(bottoms[Math.floor(Math.random() * bottoms.length)]);
            }
            
            // Layering Additions based on weather
            if (isRaining) {
                if (raincoats.length > 0) {
                    combo.push(raincoats[Math.floor(Math.random() * raincoats.length)]);
                } else if (warmLayers.length > 0) {
                    // Fallback to sweater/jacket if no raincoat available
                    combo.push(warmLayers[Math.floor(Math.random() * warmLayers.length)]);
                }
            } else if (isWinter) {
                if (warmLayers.length > 0) {
                    combo.push(warmLayers[Math.floor(Math.random() * warmLayers.length)]);
                } else if (raincoats.length > 0) {
                    // Fallback to raincoat as windbreaker if no sweater available
                    combo.push(raincoats[Math.floor(Math.random() * raincoats.length)]);
                }
            }
            
            if (combo.length > 0) combinations.push(combo);
        }
        
        let recommendedOutfit = combinations[0] || [];
        let bestScore = -1;
        
        // Evaluate with Neural Compatibility Engine
        for (const combo of combinations) {
             const top = combo.find(i => i.category === 'Tops');
             const bottom = combo.find(i => i.category === 'Bottoms');
             
             if (top && bottom) {
                 try {
                     const formData = new FormData();
                     const topPath = top.image_url.startsWith('/') ? top.image_url.substring(1) : top.image_url;
                     const botPath = bottom.image_url.startsWith('/') ? bottom.image_url.substring(1) : bottom.image_url;
                     
                     const topBuf = fs.readFileSync(path.join(__dirname, "public", topPath));
                     const botBuf = fs.readFileSync(path.join(__dirname, "public", botPath));
                     formData.append('top', new Blob([topBuf]), "top.png");
                     formData.append('bottom', new Blob([botBuf]), "bot.png");
                 
                     const aiRes = await fetch('http://localhost:8000/compatibility', {
                         method: 'POST',
                         body: formData
                     });
                     if (aiRes.ok) {
                          const data = await aiRes.json();
                          if (data.score > bestScore) {
                              bestScore = data.score;
                              recommendedOutfit = combo;
                          }
                     }
                 } catch(err) {
                    // Fallback silently if AI is offline
                 } 
             }
        }
        
        const outfitCombo = {
            id: uuidv4(),
            name: `${targetGender !== 'Unisex' ? targetGender + "'s" : "Unisex"} ${occasion || 'Casual'} Outfit`,
            items: recommendedOutfit,
            weather: weather?.condition || 'Unknown',
            temperature: weather?.temperature ? Math.round(weather.temperature) : undefined,
            occasion: occasion || 'Casual',
            image: recommendedOutfit[0]?.image_url || '/placeholder.svg',
            favorite: false,
            reason: aiReason
        };
        
        res.json({ recommendations: [outfitCombo], warning: weatherWarning });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Delete a scheduled outfit
app.delete("/api/calendar/scheduled/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const result = await db.run(`DELETE FROM scheduled_outfits WHERE id = ?`, [id]);
        if (result.changes > 0) {
            res.json({ success: true, message: "Scheduled outfit deleted" });
        } else {
            res.status(404).json({ error: "Outfit not found" });
        }
    } catch (error) {
        console.error("Database error deleting scheduled outfit:", error);
        res.status(500).json({ error: "Failed to delete scheduled outfit" });
    }
});