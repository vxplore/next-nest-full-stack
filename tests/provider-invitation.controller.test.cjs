/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS test loads ts-node. */
require("reflect-metadata");
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  PublicProviderInvitationController,
} = require("../server/modules/public/provider-invitation/provider-invitation.controller");

function createResponse() {
  return {
    statusCode: undefined,
    contentType: undefined,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    type(contentType) {
      this.contentType = contentType;
      return this;
    },
    send(body) {
      this.body = body;
      return this;
    },
  };
}

test("accepted invitation page renders the configured provider login button", async () => {
  const previousAppUrl = process.env.APP_URL;
  process.env.APP_URL = "https://providers.example.com/";
  const controller = new PublicProviderInvitationController({
    async respondToInvitation() {
      return { status: "ACCEPTED", data: { name: "Dr. Example" } };
    },
  });
  const response = createResponse();

  try {
    await controller.respond("token", "true", { headers: {} }, response);
  } finally {
    if (previousAppUrl === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = previousAppUrl;
  }

  assert.equal(response.statusCode, 200);
  assert.match(response.body, /Login to Provider Portal/);
  assert.match(
    response.body,
    /href="https:\/\/providers\.example\.com\/provider\/login"/,
  );
});

test("rejected invitation page does not render a login button", async () => {
  const controller = new PublicProviderInvitationController({
    async respondToInvitation() {
      return { status: "REJECTED", data: { name: "Dr. Example" } };
    },
  });
  const response = createResponse();

  await controller.respond("token", "false", { headers: {} }, response);

  assert.doesNotMatch(response.body, /Login to Provider Portal/);
  assert.doesNotMatch(response.body, /class="button"/);
});
