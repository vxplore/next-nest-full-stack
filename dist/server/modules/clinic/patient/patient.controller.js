"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClinicPatientController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const api_exception_filter_1 = require("../../../common/api-exception.filter");
const api_response_1 = require("../../../common/helper/api-response");
const patient_service_1 = require("./patient.service");
const create_patient_dto_1 = require("./dtos/req/create-patient.dto");
const list_patients_query_dto_1 = require("./dtos/req/list-patients-query.dto");
let ClinicPatientController = class ClinicPatientController {
    constructor(clinicPatientService) {
        this.clinicPatientService = clinicPatientService;
    }
    async createPatient(createPatientDto, request) {
        if (!request.clinicUser) {
            throw new common_1.UnauthorizedException("Authentication required");
        }
        const patient = await this.clinicPatientService.createPatient(createPatientDto, request.clinicUser);
        return (0, api_response_1.apiSuccess)(patient, "Patient created successfully");
    }
    async findAll(query, request) {
        if (!request.clinicUser) {
            throw new common_1.UnauthorizedException("Authentication required");
        }
        const patients = await this.clinicPatientService.findAll(query, request.clinicUser);
        return (0, api_response_1.apiSuccess)(patients, "Patients retrieved successfully");
    }
};
exports.ClinicPatientController = ClinicPatientController;
__decorate([
    (0, common_1.Post)(),
    (0, swagger_1.ApiOperation)({ summary: "Create a patient and address in the clinic" }),
    (0, swagger_1.ApiCreatedResponse)({ description: "Patient and address were created." }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_patient_dto_1.CreatePatientDto, Object]),
    __metadata("design:returntype", Promise)
], ClinicPatientController.prototype, "createPatient", null);
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: "List clinic patients with filters and pagination" }),
    (0, swagger_1.ApiOkResponse)({ description: "Patients were retrieved." }),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [list_patients_query_dto_1.ListPatientsQueryDto, Object]),
    __metadata("design:returntype", Promise)
], ClinicPatientController.prototype, "findAll", null);
exports.ClinicPatientController = ClinicPatientController = __decorate([
    (0, swagger_1.ApiTags)("Clinic patients"),
    (0, swagger_1.ApiCookieAuth)("clinic_access_token"),
    (0, common_1.Controller)("api/clinic/patients"),
    (0, common_1.UseFilters)(api_exception_filter_1.ApiExceptionFilter),
    __metadata("design:paramtypes", [patient_service_1.ClinicPatientService])
], ClinicPatientController);
