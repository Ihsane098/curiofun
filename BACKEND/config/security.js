"use strict";
const DEFAULT_ORIGINS=["http://localhost:3000","http://127.0.0.1:3000","http://localhost:5173","http://127.0.0.1:5173","http://localhost:5500","http://127.0.0.1:5500","http://localhost:5503","http://127.0.0.1:5503"];
function allowedOrigins(env=process.env){
    const values=env.CORS_ALLOWED_ORIGINS===undefined?(env.NODE_ENV==="production"?[]:DEFAULT_ORIGINS):env.CORS_ALLOWED_ORIGINS.split(",").map(s=>s.trim()).filter(Boolean);
    const allowed=new Set();
    for(const value of values){
        let url;
        try{url=new URL(value);}catch{throw Error("Origine CORS invalide");}
        if(!["http:","https:"].includes(url.protocol)||url.origin!==value||url.username||url.password)
            throw Error("CORS_ALLOWED_ORIGINS doit contenir des origines exactes sans chemin");
        if(env.NODE_ENV==="production"&&url.protocol!=="https:")throw Error("HTTPS requis en production");
        allowed.add(value);
    }
    return allowed;
}
function corsOptions(env=process.env){
    const allowed=allowedOrigins(env);
    return {origin(origin,callback){
        if(origin===undefined)return callback(null,false);
        if(allowed.has(origin))return callback(null,true);
        return callback(Object.assign(Error("Origine interdite"),{code:"CORS_FORBIDDEN"}));
    },methods:["GET","POST","PATCH","OPTIONS"],allowedHeaders:["Content-Type","Authorization"],credentials:false,
        exposedHeaders:["RateLimit","RateLimit-Policy","Retry-After"],maxAge:600};
}
function validateJwtSecret(secret){
    if(typeof secret!=="string"||Buffer.byteLength(secret,"utf8")<32||secret!==secret.trim()||
        /^(?:remplacer|replace|change.?me|your.?secret|example|mot.?de.?passe)/i.test(secret)||new Set(secret).size<12)
        throw Error("JWT_SECRET doit etre une valeur aleatoire forte (32 octets minimum)");
    return secret;
}
function validSubject(value){
    return (typeof value==="string"||typeof value==="number")&&/^[1-9][0-9]*$/.test(String(value))&&
        Number.isSafeInteger(Number(value))&&Number(value)<=4294967295;
}
function validateTokenClaims(decoded){
    return !!decoded&&typeof decoded==="object"&&validSubject(decoded.sub)&&["parent","child"].includes(decoded.role)&&
        Number.isInteger(decoded.iat)&&Number.isInteger(decoded.exp)&&decoded.exp>decoded.iat;
}
module.exports={allowedOrigins,corsOptions,validateJwtSecret,validSubject,validateTokenClaims};
