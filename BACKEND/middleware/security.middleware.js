"use strict";
function securityHeaders(req,res,next){
    res.set("X-Content-Type-Options","nosniff");
    res.set("X-Frame-Options","DENY");
    res.set("Referrer-Policy","no-referrer");
    res.set("Content-Security-Policy","default-src 'none'; frame-ancestors 'none'; base-uri 'none'");
    res.set("Cache-Control","no-store");
    if(req.secure)res.set("Strict-Transport-Security","max-age=31536000");
    next();
}
module.exports={securityHeaders};
