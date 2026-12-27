import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as exported from "../dist/index.js";

const { createDialfar, DEFAULT_BASE_URL } = exported;
const operations = Object.values(JSON.parse(readFileSync(new URL("../openapi.json", import.meta.url), "utf8")).paths)
  .flatMap((methods) => Object.values(methods).map((operation) => operation.operationId)).sort();

/** A client whose fetch records each request and answers with `reply(request)`. */
function recorded(reply = () => Response.json({ data: {} }), options = {}) {
  const requests = [];
  const fetch = async (input, init) => { const request = new Request(input, init); requests.push(request); return reply(request); };
  return { dialfar: createDialfar({ apiKey: "df_test", fetch, ...options }), requests };
}

test("one function per operation, named as the operationIds, bound and exported", () => {
  assert.equal(operations.length, 17);
  const { dialfar } = recorded();
  assert.deepEqual(Object.keys(dialfar).filter((name) => name !== "client").sort(), operations);
  for (const name of operations) assert.equal(typeof exported[name], "function", name);
  assert.equal(typeof dialfar.client.interceptors.response.use, "function");
  assert.equal(DEFAULT_BASE_URL, "https://dialfar.com");
});

test("requests: base URL, bearer key, headers, path, queries and JSON bodies", async () => {
  const { dialfar, requests } = recorded(undefined, { headers: { "x-request-id": "sdk-request-0001" } });
  await dialfar.getBalance();
  await dialfar.lookupNumber({ query: { number: "+44 20 7946 0958", carrierRateUsd: 2.5 } });
  await dialfar.getCall({ path: { id: "call_1" } });
  await dialfar.estimateCost({ body: { calls: [{ countryOrNumber: "Japan", lineType: "mobile", minutes: 5 }] } });
  const [balance, lookup, call, estimate] = requests;
  assert.equal(balance.url, "https://dialfar.com/api/v1/balance");
  assert.equal(balance.headers.get("authorization"), "Bearer df_test");
  assert.equal(balance.headers.get("x-request-id"), "sdk-request-0001");
  assert.equal(new URL(lookup.url).searchParams.get("number"), "+44 20 7946 0958");
  assert.equal(new URL(lookup.url).searchParams.get("carrierRateUsd"), "2.5");
  assert.equal(new URL(call.url).pathname, "/api/v1/calls/call_1");
  assert.deepEqual([estimate.method, new URL(estimate.url).pathname, estimate.headers.get("content-type"), await estimate.json()],
    ["POST", "/api/v1/estimates", "application/json", { calls: [{ countryOrNumber: "Japan", lineType: "mobile", minutes: 5 }] }]);
});

test("another deployment's base URL, without its trailing slash", async () => {
  const { dialfar, requests } = recorded(undefined, { baseUrl: "http://127.0.0.1:3000/" });
  await dialfar.listCountries();
  assert.equal(requests[0].url, "http://127.0.0.1:3000/api/v1/countries");
});

test("answers: data on success; an envelope by default and an exception with throwOnError on failure", async () => {
  const ok = recorded(() => Response.json({ data: { balance: "$9.68", balanceUsd: 9.68 } }));
  const result = await ok.dialfar.getBalance();
  assert.equal(result.data.data.balanceUsd, 9.68);
  const envelope = { error: { code: "forbidden", message: "This key lacks the permission 'calls:make'. Create a key with it in Settings." } };
  const { dialfar } = recorded(() => Response.json(envelope, { status: 403 }));
  const refused = await dialfar.listCalls();
  assert.deepEqual([refused.data, refused.error, refused.response.status], [undefined, envelope, 403]);
  await assert.rejects(dialfar.listCalls({ throwOnError: true }), (error) => {
    assert.deepEqual(error, envelope);
    return true;
  });
});

test("a call's own client wins over the bound one", async () => {
  const first = recorded(), second = recorded();
  await first.dialfar.listContacts({ client: second.dialfar.client });
  assert.deepEqual([first.requests.length, second.requests.length], [0, 1]);
});
