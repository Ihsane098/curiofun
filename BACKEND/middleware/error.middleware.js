"use strict";
function notFound(req,res){return res.status(404).json({message:"Route introuvable"});}
function errorHandler(error,req,res,next){
    if(res.headersSent)return next(error);
    if(error.code==="CORS_FORBIDDEN")return res.status(403).json({message:"Origine interdite"});
    if(error.type==="entity.too.large"||error.status===413)return res.status(413).json({message:"Requete trop volumineuse"});
    if(error.type==="entity.parse.failed"||error.type==="request.aborted"||error.status===400)
        return res.status(400).json({message:"Requete invalide"});
    if(error.status===415)return res.status(415).json({message:"Format non pris en charge"});
    console.error("Erreur HTTP :",error.code||error.name);
    return res.status(500).json({message:"Erreur interne du serveur"});
}
module.exports={notFound,errorHandler};
