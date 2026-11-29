const crypto=require("crypto");
const jwt=require("jsonwebtoken");
const {response,userFromEvent,sessionCookie,parseBody}=require("./lib/common");

// Confronto a tempo costante tramite hash SHA-256 (lunghezza fissa), così la risposta
// non rivela informazioni sulla lunghezza o sul contenuto delle credenziali attese.
function safeEqual(a,b){
  const ha=crypto.createHash("sha256").update(String(a),"utf8").digest();
  const hb=crypto.createHash("sha256").update(String(b),"utf8").digest();
  return crypto.timingSafeEqual(ha,hb);
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));

exports.handler=async(event)=>{
  try{
    if(event.httpMethod==="GET")return response(200,{authenticated:!!userFromEvent(event)});
    if(event.httpMethod!=="POST")return response(405,{error:"Metodo non supportato."});

    // Credenziali dell'amministratore: solo variabili d'ambiente segrete su Netlify.
    const expectedUser=String(process.env.ADMIN_USERNAME||"").trim();
    const expectedPass=String(process.env.ADMIN_PASSWORD||"").replace(/[\r\n]+$/,"");
    if(!expectedUser||!expectedPass){
      console.error("auth: ADMIN_USERNAME o ADMIN_PASSWORD non configurate su Netlify.");
      return response(503,{error:"Accesso amministratore non configurato."});
    }
    if(!process.env.SESSION_SECRET)return response(500,{error:"SESSION_SECRET non configurata."});

    const {username,password}=parseBody(event);
    if(!username||!password)return response(400,{error:"Inserisci username e password."});
    const userOk=safeEqual(String(username).trim(),expectedUser);
    const passOk=safeEqual(String(password),expectedPass);
    if(!(userOk&&passOk)){await wait(600);return response(401,{error:"Username o password non corretti."});}

    const token=jwt.sign({sub:expectedUser,role:"admin"},process.env.SESSION_SECRET,{expiresIn:"8h"});
    return response(200,{authenticated:true},{"Set-Cookie":sessionCookie(token)});
  }catch(e){console.error(e);return response(500,{error:"Errore durante l'accesso."});}
};
