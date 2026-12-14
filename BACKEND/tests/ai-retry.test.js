"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { generateAIResponse } = require("../services/ai.service");

function mockGroq(t, responses) {
    const oldKey = process.env.API_KEY;
    const oldModel = process.env.AI_MODEL;

    process.env.API_KEY = "fake-test-key";
    process.env.AI_MODEL = "openai/gpt-oss-20b";

    t.after(() => {
        if (oldKey === undefined) delete process.env.API_KEY;
        else process.env.API_KEY = oldKey;

        if (oldModel === undefined) delete process.env.AI_MODEL;
        else process.env.AI_MODEL = oldModel;
    });

    let calls = 0;

    t.mock.method(globalThis, "fetch", async () => {
        const response = responses[calls++];
        assert.ok(response, "Appel supplementaire inattendu");
        return response;
    });

    return () => calls;
}

function success() {
    return Response.json({
        choices: [
            {
                message: {
                    content: '{"success":true}'
                },
                finish_reason: "stop"
            }
        ]
    });
}

function failure(status, code, retryAfter) {
    return Response.json(
        { error: { code } },
        {
            status,
            headers: retryAfter === undefined
                ? {}
                : { "retry-after": retryAfter }
        }
    );
}

test("Generation normale sans retry", async (t) => {
    const calls = mockGroq(t, [success()]);

    const result = await generateAIResponse("Test", "Test");

    assert.equal(result.success, true);
    assert.equal(calls(), 1);
});

test("Erreur JSON 400 puis succes", async (t) => {
    const calls = mockGroq(t, [
        failure(400, "json_validate_failed"),
        success()
    ]);

    const result = await generateAIResponse("Test", "Test");

    assert.equal(result.success, true);
    assert.equal(calls(), 2);
});

test("Erreur 429 temporaire puis succes", async (t) => {
    const calls = mockGroq(t, [
        failure(429, "rate_limit_exceeded", "1"),
        success()
    ]);

    const result = await generateAIResponse("Test", "Test");

    assert.equal(result.success, true);
    assert.equal(calls(), 2);
});

test("Erreur 429 avec attente trop longue", async (t) => {
    const calls = mockGroq(t, [
        failure(429, "rate_limit_exceeded", "60")
    ]);

    await assert.rejects(
        generateAIResponse("Test", "Test"),
        { status: 429 }
    );

    assert.equal(calls(), 1);
});

test("Erreur authentification sans retry", async (t) => {
    const calls = mockGroq(t, [
        failure(401, "invalid_api_key")
    ]);

    await assert.rejects(
        generateAIResponse("Test", "Test"),
        { status: 401 }
    );

    assert.equal(calls(), 1);
});

test("Pas de boucle infinie en cas d'erreurs JSON", async (t) => {
    const calls = mockGroq(t, [
        failure(400, "json_validate_failed"),
        failure(400, "json_validate_failed")
    ]);

    await assert.rejects(
        generateAIResponse("Test", "Test"),
        { status: 400 }
    );

    assert.equal(calls(), 2);
});
test("Schema et plafond identiques apres retry", async t=>{
    const original=globalThis.fetch;
    const oldKey=process.env.API_KEY,oldModel=process.env.AI_MODEL;
    process.env.API_KEY="fake-test-key";process.env.AI_MODEL="openai/gpt-oss-20b";
    t.after(()=>{if(oldKey===undefined)delete process.env.API_KEY;else process.env.API_KEY=oldKey;
        if(oldModel===undefined)delete process.env.AI_MODEL;else process.env.AI_MODEL=oldModel;});
    const schema={type:"object",properties:{success:{type:"boolean"}},required:["success"],additionalProperties:false};
    const requests=[];
    t.mock.method(globalThis,"fetch",async(_,opts)=>{
        requests.push(JSON.parse(opts.body));
        return requests.length===1?failure(400,"json_validate_failed"):success();
    });
    await generateAIResponse("Test","Test",schema,4000);
    assert.equal(requests.length,2);
    assert.deepEqual(requests[0],requests[1]);
    assert.equal(requests[0].max_completion_tokens,4000);
    assert.equal(requests[0].response_format.json_schema.strict,true);
    assert.deepEqual(requests[0].response_format.json_schema.schema,schema);
});
test("JSON tronque puis succes",async t=>{
    const calls=mockGroq(t,[Response.json({choices:[{message:{content:'{"partial":'},finish_reason:"length"}]}),success()]);
    assert.equal((await generateAIResponse("Test","Test")).success,true);
    assert.equal(calls(),2);
});
test("429 sans Retry-After ne relance pas",async t=>{
    const calls=mockGroq(t,[failure(429,"rate_limit_exceeded")]);
    await assert.rejects(generateAIResponse("Test","Test"),{status:429});
    assert.equal(calls(),1);
});
