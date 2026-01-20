import express from "express";
import path from "path";
import cors from "cors";
import bcrypt from "bcrypt";



import sqlite3 from "sqlite3";
import { open } from "sqlite";
import { fileURLToPath } from "url";
import { dirname } from "path";
import { userInfo } from "os";
const app = express();
app.use(cors());

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const dbPath = path.join(__dirname, "usersList.db");

let db = null;

const initializeDBAndServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    });
    app.listen(3000, () => {
      console.log("Server Running at http://localhost:3000/");
    });
  } catch (e) {
    console.log(`DB Error: ${e.message}`);
    process.exit(1);
  }
};

initializeDBAndServer();



app.use(express.json());

app.post("/profile",async (request,response)=>{
    const {username, password} = request.body;
    const checkUserQuery = `select * from users where name = '${username}' and password = '${password}';`
    const dbUser = await db.get(checkUserQuery);
    if(dbUser===undefined){
        response.status(400);
        response.send("Invalid user");
    }else{
        response.send("Login success!");
    }
})