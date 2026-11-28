const {db,response,requireAdmin,parseBody}=require("./lib/common");
exports.handler=async(event)=>{
  try{
    const sql=db(), method=event.httpMethod, id=event.queryStringParameters?.id;
    if(method==="GET"){
      const rows=await sql`SELECT id, match_code, match_day, to_char(match_date, 'YYYY-MM-DD') AS match_date, to_char(match_time, 'HH24:MI') AS match_time, home_team, away_team, venue, address, city, result, notes, weekday, location_raw FROM matches ORDER BY match_date, match_time, match_day`;
      return response(200,{matches:rows});
    }
    if(!requireAdmin(event))return response(401,{error:"Accesso amministratore richiesto."});
    if(method==="POST"||method==="PUT"){
      const b=parseBody(event);
      const required=["match_date","match_time","home_team","away_team","match_day"];
      if(required.some(k=>!b[k]))return response(400,{error:"Compila tutti i campi obbligatori."});
      if(method==="POST"){
        const rows=await sql`INSERT INTO matches (match_day,match_date,match_time,home_team,away_team,venue,address,city,result,notes,updated_at)
          VALUES (${b.match_day},${b.match_date},${b.match_time},${b.home_team},${b.away_team},${b.venue||null},${b.address||null},${b.city||null},${b.result||null},${b.notes||null},NOW()) RETURNING id`;
        return response(201,{id:rows[0].id});
      }
      if(!id)return response(400,{error:"ID partita mancante."});
      const rows=await sql`UPDATE matches SET match_day=${b.match_day},match_date=${b.match_date},match_time=${b.match_time},
        home_team=${b.home_team},away_team=${b.away_team},venue=${b.venue||null},address=${b.address||null},city=${b.city||null},
        result=${b.result||null},notes=${b.notes||null},updated_at=NOW() WHERE id=${id} RETURNING id`;
      return rows.length?response(200,{id:rows[0].id}):response(404,{error:"Partita non trovata."});
    }
    if(method==="DELETE"){
      if(!id)return response(400,{error:"ID partita mancante."});
      const rows=await sql`DELETE FROM matches WHERE id=${id} RETURNING id`;
      return rows.length?response(200,{deleted:true}):response(404,{error:"Partita non trovata."});
    }
    return response(405,{error:"Metodo non supportato."},{Allow:"GET, POST, PUT, DELETE"});
  }catch(e){console.error(e);return response(500,{error:"Errore del server. Verifica la configurazione del database."});}
};
