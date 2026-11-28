const bcrypt=require("bcryptjs");
const jwt=require("jsonwebtoken");
const {db,response,userFromEvent,sessionCookie,parseBody}=require("./lib/common");
exports.handler=async(event)=>{
  try{
    const sql=db();
    if(event.httpMethod==="GET"){
      const rows=await sql`SELECT COUNT(*)::int AS n FROM admin_credentials`;
      return response(200,{authenticated:!!userFromEvent(event),setupNeeded:Number(rows[0].n)===0});
    }
    if(event.httpMethod!=="POST")return response(405,{error:"Metodo non supportato."});
    const {username,password}=parseBody(event);
    if(!username||!password)return response(400,{error:"Inserisci username e password."});
    const rows=await sql`SELECT username,password_hash FROM admin_credentials WHERE username=${String(username).trim()}`;
    if(!rows.length||!await bcrypt.compare(String(password),rows[0].password_hash))return response(401,{error:"Username o password non corretti."});
    if(!process.env.SESSION_SECRET)return response(500,{error:"SESSION_SECRET non configurata."});
    const token=jwt.sign({sub:rows[0].username,role:"admin"},process.env.SESSION_SECRET,{expiresIn:"8h"});
    return response(200,{authenticated:true},{ "Set-Cookie":sessionCookie(token) });
  }catch(e){console.error(e);return response(500,{error:"Errore durante l'accesso."});}
};
