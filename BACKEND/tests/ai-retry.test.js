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