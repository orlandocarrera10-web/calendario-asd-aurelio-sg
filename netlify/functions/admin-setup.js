const bcrypt=require("bcryptjs");
const crypto=require("crypto");
const {db,response,parseBody}=require("./lib/common");

// Normalizza un token: rimuove spazi/a-capo iniziali e finali, caratteri invisibili
// (BOM, zero-width) e virgolette accidentali attorno al valore; uniforma la codifica Unicode.
function normalizeToken(value){
  let t=String(value??"").normalize("NFKC").replace(/[​-‍⁠﻿]/g,"").trim();
  if(t.length>=2&&((t.startsWith('"')&&t.endsWith('"'))||(t.startsWith("'")&&t.endsWith("'"))))t=t.slice(1,-1).trim();
  return t;
}

// Confronto a tempo costante indipendente dalla lunghezza: si confrontano gli hash SHA-256
// (sempre 32 byte), così timingSafeEqual non solleva eccezioni con token di lunghezza diversa.
function tokensMatch(provided,expected){
  const a=crypto.createHash("sha256").update(provided,"utf8").digest();
  const b=crypto.createHash("sha256").update(expected,"utf8").digest();
  return crypto.timingSafeEqual(a,b);
}

exports.handler=async(event)=>{
  try{
    if(event.httpMethod!=="POST")return response(405,{error:"Metodo non supportato."});
    const expected=normalizeToken(process.env.ADMIN_SETUP_TOKEN);
    if(!expected){
      console.error("admin-setup: ADMIN_SETUP_TOKEN non disponibile nel runtime della Function (variabile assente o deploy non aggiornato).");
      return response(503,{error:"Configurazione iniziale non disponibile: token non configurato sul server."});
    }
    const {username,password,setupToken}=parseBody(event);
    const provided=normalizeToken(setupToken);
    if(!provided||!tokensMatch(provided,expected))return response(403,{error:"Token di configurazione non valido."});

    const user=String(username??"").trim(), pass=String(password??"");
    if(!user||user.length>100||pass.length<10)return response(400,{error:"Username obbligatorio e password di almeno 10 caratteri."});

    const sql=db();
    const existing=await sql`SELECT COUNT(*)::int AS n FROM admin_credentials`;
    if(Number(existing[0].n)>0)return response(409,{error:"Amministratore già configurato."});

    const hash=await bcrypt.hash(pass,12);
    // Inserimento in una transazione con lock: due richieste simultanee non possono
    // creare due amministratori (la seconda trova la tabella già popolata).
    const [,inserted]=await sql.transaction([
      sql`SELECT pg_advisory_xact_lock(784512309)`,
      sql`INSERT INTO admin_credentials (username,password_hash,updated_at)
          SELECT ${user},${hash},NOW()
          WHERE NOT EXISTS (SELECT 1 FROM admin_credentials)
          RETURNING id`
    ]);
    if(!inserted.length)return response(409,{error:"Amministratore già configurato."});
    return response(201,{created:true,message:"Amministratore creato. Ora accedi con username e password."});
  }catch(e){console.error(e);return response(500,{error:"Impossibile creare l'amministratore."});}
};
