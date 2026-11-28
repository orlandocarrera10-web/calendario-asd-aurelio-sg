const {response,clearCookie}=require("./lib/common");
exports.handler=async(event)=>{
  if(event.httpMethod!=="POST")return response(405,{error:"Metodo non supportato."});
  return response(200,{loggedOut:true},{"Set-Cookie":clearCookie()});
};
