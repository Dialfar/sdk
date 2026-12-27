# Dialfar TypeScript SDK

[![npm](https://img.shields.io/npm/v/@dialfar/sdk?label=npm)](https://www.npmjs.com/package/@dialfar/sdk)
[![license](https://img.shields.io/npm/l/@dialfar/sdk)](./LICENSE)
[![docs](https://img.shields.io/badge/docs-docs.dialfar.com-blue)](https://docs.dialfar.com/sdks/typescript)

Typed access to the [Dialfar](https://dialfar.com) API. Look up what a call to any number costs, find the number a bank or an airline publishes for callers abroad, and read your Dialfar account.

The SDK has one function for each endpoint and is generated from the API's OpenAPI document. It has no runtime dependencies. It needs Node.js 22 or later, and also runs in Bun and Deno.

## Install

```bash
npm install @dialfar/sdk
```

You need an API key, which starts with `df_`. Create an account on [dialfar.com](https://dialfar.com), confirm your email address and open **Settings → AI & MCP API keys**. The API is free; you pay for calls only.

## First request

```ts
import { createDialfar } from "@dialfar/sdk";

const dialfar = createDialfar({ apiKey: process.env.DIALFAR_API_KEY! });

const { data, error } = await dialfar.lookupNumber({ query: { number: "+44 20 7946 0958" } });
if (error) throw new Error(`${error.error.code}: ${error.error.message}`);

console.log(data.data.reachableFromAbroad, data.data.rateUsdPerMinute);
```

Every call returns `{ data, error, request, response }`. `data` is the API's answer, whose own `data` field holds the result. A call does not throw on an HTTP error unless you pass `throwOnError: true`.

## Recipes

Parameters go in `query`, `path` and `body`, under the names in the [API reference](https://docs.dialfar.com/api-reference).

### Find a number that works from abroad

```ts
const { data: support } = await dialfar.searchSupportNumbers({ query: { query: "HSBC", country: "GB" }, throwOnError: true });
for (const desk of support.data.results) console.log(desk.name, desk.formattedPhone, desk.sourceUrl);
```

### Check planned calls against your credit

```ts
const { data: estimate } = await dialfar.estimateCost({
  body: { calls: [{ countryOrNumber: "Germany", lineType: "landline", minutes: 20 }] },
  throwOnError: true,
});
console.log(estimate.data.totalEstimatedCostUsd, estimate.data.balanceCoversEstimate);
```

### Save a contact

```ts
await dialfar.saveContact({ body: { phone: "+43 1 234567", name: "Hotel Vienna", tags: ["travel"] } });
```

### Hand a call over

The SDK does not place calls. A call starts when a person presses **Call**. A number lookup returns `callUrl`, which opens Dialfar's dial pad with the number filled in.

```ts
const { data: number } = await dialfar.lookupNumber({ query: { number: "+44 20 7946 0958" }, throwOnError: true });
console.log(number.data.callUrl);
```

Dialfar can't call emergency numbers.

## Errors

`error` holds the API's `{ error: { code, message } }`. Handle errors by `code`; the message can change.

| Code | Meaning |
| --- | --- |
| `validation_error` | A parameter is missing or wrong |
| `unauthorized` | No key, or a wrong or revoked one |
| `forbidden` | The key lacks the permission |
| `not_found` | Nothing at this id or address |
| `rate_limited` | Too many requests this hour; wait for `Retry-After` |
| `internal_error` | An error on our side |

An account can make [300 requests an hour](https://docs.dialfar.com/rate-limits), or 60 before it has added credit.

## Functions

| Function | Endpoint |
| --- | --- |
| `lookupNumber` | `GET /numbers/lookup` |
| `listCountries`, `getCountry` | `GET /countries`, `GET /countries/{country}` |
| `estimateCost` | `POST /estimates` |
| `searchSupportNumbers` | `GET /support-numbers` |
| `getBalance` | `GET /balance` |
| `listCalls`, `getCall`, `getTranscript` | `GET /calls`, `GET /calls/{id}`, `GET /calls/{id}/transcript` |
| `listContacts`, `saveContact` | `GET /contacts`, `POST /contacts` |
| `listCallLists`, `getCallList`, `createCallList` | `GET /call-lists`, `GET /call-lists/{id}`, `POST /call-lists` |
| `listPhoneNumbers`, `searchAvailableNumbers` | `GET /phone-numbers`, `GET /phone-numbers/available` |
| `listMessages` | `GET /messages` |

## Client options

`createDialfar({ apiKey, baseUrl, fetch, headers })`. `dialfar.client` is the underlying client, for interceptors and raw requests. Keep your key on a server and out of web pages.

## Links

- [Documentation](https://docs.dialfar.com/sdks/typescript)
- [OpenAPI document](https://dialfar.com/api/v1/openapi.json)
- [Python SDK](https://github.com/Dialfar/sdk-python), [CLI](https://github.com/Dialfar/cli) and [MCP server](https://github.com/Dialfar/dialfar-mcp)
- Support at [support@dialfar.com](mailto:support@dialfar.com)

## Licence

[MIT](./LICENSE)
