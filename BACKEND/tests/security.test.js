"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {allowedOrigins,corsOptions,validateJwtSecret,validSubject,validateTokenClaims}=require("../config/security");
const {securityHeaders}=require("../middleware/security.middleware");
const {notFound,errorHandler}=require("../middleware/error.middleware");
const {validatePlacementReport}=require("../services/level-test.service");
test("CORS : liste exacte et pas de wildcard",()=>{
    const o=allowedOrigins({CORS_ALLOWED_ORIGINS:"https://app.example.com,http://localhost:5503"});
    assert.equal(o.has("https://app.example.com"),true);
    assert.equal(o.has("https://app.example.com.evil.com"),false);
    for(const bad of ["*","null","https://app.example.com/path","https://app.example.com/"])assert.throws(()=>allowedOrigins({CORS_ALLOWED_ORIGINS:bad}));
    assert.throws(()=>allowedOrigins({NODE_ENV:"production",CORS_ALLOWED_ORIGINS:"http://localhost:5503"}));
    assert.equal(allowedOrigins({NODE_ENV:"production"}).size,0);
});
test("CORS : refus explicite et client sans Origin",()=>{
    const o=corsOptions({CORS_ALLOWED_ORIGINS:"https://app.example.com"});
    o.origin("https://app.example.com",(e,ok)=>{assert.equal(e,null);assert.equal(ok,true);});
    o.origin("https://other.example.com",e=>assert.equal(e.code,"CORS_FORBIDDEN"));
    o.origin(undefined,(e,ok)=>{assert.equal(e,null);assert.equal(ok,false);});
});
test("secret JWT et identites strictes",()=>{
    const secret="abCDEF0123456789abCDEF0123456789abCDEF0123456789";
    assert.equal(validateJwtSecret(secret),secret);
    for(const bad of [undefined,"short","a".repeat(64),"remplacer_par_un_secret_aleatoire_long_et_unique"])assert.throws(()=>validateJwtSecret(bad));
    for(const bad of [0,-1,"01","1e2",1.2,4294967296,true,{}])assert.equal(validSubject(bad),false);
    assert.equal(validSubject("4294967295"),true);
    assert.equal(validateTokenClaims({sub:"2",role:"child",iat:100,exp:200}),true);
    assert.equal(validateTokenClaims({sub:"2",role:"child",iat:100}),false);
    assert.equal(validateTokenClaims({sub:"2",role:"admin",iat:100,exp:200}),false);
});
function response(){return {headers:{},code:200,body:null,set(k,v){this.headers[k]=v;return this;},status(c){this.code=c;return this;},json(b){this.body=b;return this;}};}
test("en-tetes HTTP et absence de cache",()=>{
    const res=response();let n=0;securityHeaders({secure:true},res,()=>n++);
    assert.equal(n,1);assert.equal(res.headers["Cache-Control"],"no-store");assert.equal(res.headers["X-Content-Type-Options"],"nosniff");
    assert.equal(res.headers["Strict-Transport-Security"],"max-age=31536000");
    const local=response();securityHeaders({secure:false},local,()=>{});assert.equal(Object.hasOwn(local.headers,"Strict-Transport-Security"),false);
});
test("erreurs HTTP sans fuite de donnees",()=>{
    for(const [e,code] of [[{code:"CORS_FORBIDDEN"},403],[{type:"entity.parse.failed",message:"secret"},400],[{type:"entity.too.large"},413],[{status:415},415]]){
        const r=response();errorHandler(e,{},r,()=>{});assert.equal(r.code,code);assert.equal(JSON.stringify(r.body).includes("secret"),false);
    }
    const r=response();notFound({},r);assert.equal(r.code,404);
});
test("rapport placement borne et sans lien ni donnee personnelle evidente",()=>{
    const good={level:"Explorer",cefr:"A1+",strengths:["Vocabulaire"],weaknesses:["Grammaire"],feedback:"Continue !",private:"ignore"};
    assert.equal(validatePlacementReport(good).feedback,"Continue !");
    assert.equal(Object.hasOwn(validatePlacementReport(good),"private"),false);
    for(const patch of [{cefr:"A2"},{feedback:"<script>"},{feedback:"https://example.com"},{feedback:"a".repeat(601)},{feedback:"sample@example.com"},{strengths:Array(6).fill("ok")}])
        assert.throws(()=>validatePlacementReport({...good,...patch}));
});
