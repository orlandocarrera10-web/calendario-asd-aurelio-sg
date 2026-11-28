const bcrypt=require("bcryptjs");
const crypto=require("crypto");
const {db,response,parseBody}=require("./lib/common");
exports.handler=async(event)=>{
  try{
    if(event.httpMethod!=="POST")return response(405,{error:"Metodo non supportato."});
    const {username,password,setupToken}=parseBody(event);
    const expected=process.env.ADMIN_SETUP_TOKEN||"";
    if(!expected||!setupToken||!crypto.timingSafeEqual(Buffer.from(String(setupToken)),Buffer.from(expected)))return response(403,{error:"Token di configurazione non valido."});
    if(!username||String(username).length>100||!password||String(password).length<10)return response(400,{error:"Username obbligatorio e password di almeno 10 caratteri."});
    const sql=db(), existing=await sql`SELECT COUNT(*)::int AS n FROM admin_credentials`;
    if(Number(existing[0].n)>0)return response(409,{error:"Amministratore già configurato."});
    const hash=await bcrypt.hash(String(password),12);
    await sql`INSERT INTO admin_credentials (username,password_hash,updated_at) VALUES (${String(username).trim()},${hash},NOW())`;
    return response(201,{created:true,message:"Amministratore creato. Ora accedi con username e password."});
  }catch(e){console.error(e);return response(500,{error:"Impossibile creare l'amministratore."});}
};
