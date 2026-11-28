const jwt = require("jsonwebtoken");
const { neon } = require("@neondatabase/serverless");
function db(){ if(!process.env.DATABASE_URL) throw new Error("DATABASE_URL non configurata su Netlify"); return neon(process.env.DATABASE_URL); }
function headers(extra={}){return {"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",...extra};}
function response(statusCode,body,extra={}){return {statusCode,headers:headers(extra),body:JSON.stringify(body)};}
function cookie(event){
  const raw=event.headers?.cookie||event.headers?.Cookie||"";
  const item=raw.split(";").map(x=>x.trim()).find(x=>x.startsWith("aurelio_session="));
  return item?decodeURIComponent(item.split("=").slice(1).join("=")):"";
}
function userFromEvent(event){
  const token=cookie(event); if(!token||!process.env.SESSION_SECRET)return null;
  try{return jwt.verify(token,process.env.SESSION_SECRET);}catch{return null;}
}
function requireAdmin(event){
  const u=userFromEvent(event);return u&&u.role==="admin"?u:null;
}
function sessionCookie(token){
  return `aurelio_session=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`;
}
function clearCookie(){return "aurelio_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0";}
function parseBody(event){try{return JSON.parse(event.body||"{}");}catch{return {};}}
module.exports={db,response,requireAdmin,userFromEvent,sessionCookie,clearCookie,parseBody};
