/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS test loads ts-node. */
require("reflect-metadata");
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  ClinicPatientService,
} = require("../server/modules/clinic/patient/patient.service");

const clinicUser = {
  uid: "user_001",
  centralAccountUid: "account_001",
  organizationUid: "organization_001",
  centerUid: "center_001",
};

test("ClinicPatientService.createPatient stores the current patient fields", async () => {
  let createArgs;
  const service = new ClinicPatientService({
    patient: {
      async create(args) {
        createArgs = args;
        return { uid: "patient_01", name: args.data.name };
      },
    },
  });

  const result = await service.createPatient(
    {
      name: "  Ada Lovelace ",
      gender: "FEMALE",
      language: "es",
      address: {
        addressLine1: "1 Main Street",
        city: "Austin",
        countryCode: "US",
      },
    },
    clinicUser,
  );

  assert.deepEqual(result, { id: "patient_01", name: "Ada Lovelace" });
  assert.equal(createArgs.data.name, "Ada Lovelace");
  assert.equal(createArgs.data.dob, null);
  assert.equal(createArgs.data.phone, null);
  assert.equal(createArgs.data.gender, "FEMALE");
  assert.equal(createArgs.data.language, "es");
  assert.equal(createArgs.data.created_by, clinicUser.uid);
});
