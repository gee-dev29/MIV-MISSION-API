import { OpenAPIObject } from '@nestjs/swagger';

const HTTP_METHODS = [
  'get',
  'post',
  'put',
  'patch',
  'delete',
  'options',
  'head',
] as const;

/**
 * Explicit operationIds keyed by `METHOD /openapi-path`.
 *
 * OperationIds are action-style camelCase names (for example `getMissionaries`
 * or `createMissionField`) so generated clients get readable method names that
 * are not tied to the HTTP verb or the raw path shape.
 */
export const OPERATION_IDS: Record<string, string> = {
  'POST /auth/login': 'login',
  'POST /auth/forgot-password': 'forgotPassword',
  'POST /auth/reset-password': 'resetPassword',
  'GET /auth/activation/{token}': 'getAccountActivationDetails',
  'POST /auth/activate': 'activateAccount',
  'GET /users': 'getUsers',
  'POST /users': 'createUser',
  'PATCH /users/{id}': 'updateUser',
  'DELETE /users/{id}': 'deactivateUser',
  'GET /roles': 'getRoles',
  'POST /roles': 'createRole',
  'PATCH /roles/{id}': 'updateRole',
  'DELETE /roles/{id}': 'deleteRole',
  'PATCH /roles/{id}/permissions': 'assignRolePermissions',
  'GET /permissions': 'getPermissions',
  'GET /mission-fields': 'getMissionFields',
  'POST /mission-fields': 'createMissionField',
  'GET /mission-fields/{id}': 'getMissionField',
  'PATCH /mission-fields/{id}': 'updateMissionField',
  'DELETE /mission-fields/{id}': 'deleteMissionField',
  'GET /mission-fields/{id}/missionary-history':
    'getMissionFieldMissionaryHistory',
  'GET /mission-fields/admin/all': 'getMissionFieldsAdmin',
  'GET /mission-fields/admin/{id}': 'getMissionFieldAdmin',
  'PATCH /mission-fields/{id}/verify': 'verifyMissionField',
  'GET /mission-fields/{missionFieldId}/needs': 'getMissionFieldNeeds',
  'GET /mission-fields/{missionFieldId}/needs/admin':
    'getMissionFieldNeedsAdmin',
  'GET /mission-field-needs/{id}': 'getMissionFieldNeed',
  'PATCH /mission-field-needs/{id}': 'updateMissionFieldNeed',
  'DELETE /mission-field-needs/{id}': 'deleteMissionFieldNeed',
  'POST /mission-field-needs': 'createMissionFieldNeed',
  'POST /mission-field-needs/batch': 'createMissionFieldNeedBatch',
  'PATCH /mission-field-needs/{id}/verify': 'verifyMissionFieldNeed',
  'GET /missionaries': 'getMissionaries',
  'GET /missionaries/me': 'getMyMissionaryProfile',
  'POST /missionaries': 'createMissionary',
  'GET /missionaries/{id}': 'getMissionary',
  'PATCH /missionaries/{id}': 'updateMissionary',
  'DELETE /missionaries/{id}': 'deleteMissionary',
  'PATCH /missionaries/{id}/assign': 'assignMissionField',
  'GET /missionaries/{missionaryId}/family': 'getMissionaryFamily',
  'POST /family-members': 'createFamilyMember',
  'PATCH /family-members/{id}': 'updateFamilyMember',
  'DELETE /family-members/{id}': 'deleteFamilyMember',
  'POST /donations': 'createDonation',
  'GET /donations': 'getDonations',
  'GET /donations/{reference}': 'getDonation',
  'POST /payments/webhooks/stripe': 'handleStripeWebhook',
  'POST /payments/webhooks/paystack': 'handlePaystackWebhook',
  'POST /newsletter-subscriptions': 'subscribeNewsletter',
  'DELETE /newsletter-subscriptions/{subscriptionId}': 'unsubscribeNewsletter',
  'GET /newsletter-subscriptions/mission-fields/{missionFieldId}':
    'getNewsletterSubscribers',
  'POST /missionaries/{missionaryId}/newsletters':
    'createMissionFieldNewsletter',
  'POST /paid-subscriptions': 'createPaidSubscription',
  'GET /paid-subscriptions': 'getPaidSubscriptions',
  'GET /paid-subscriptions/{reference}': 'getPaidSubscription',
  'POST /paid-subscriptions/{reference}/cancel': 'cancelPaidSubscription',
  'GET /reports/overview': 'getReportOverview',
  'GET /reports/mission-fields/{id}/summary': 'getMissionFieldReportSummary',
  'GET /reports/mission-fields/{id}/trends': 'getMissionFieldReportTrends',
  'GET /reports/mission-fields/{missionFieldId}/needs/{needId}':
    'getMissionFieldNeedAnalytics',
  'POST /uploads/image': 'uploadImage',
  'POST /uploads/video': 'uploadVideo',
  'POST /messages': 'sendMessage',
  'GET /files/{bucket}/{folder}/{name}': 'viewFile',
};

interface OperationLike {
  operationId?: string;
  summary?: string;
  description?: string;
}

/**
 * Assign explicit camelCase operationIds and normalize every operation so the
 * OpenAPI YAML emits `description` immediately before `operationId`.
 */
export function applyApiOperationIds(document: OpenAPIObject): OpenAPIObject {
  const paths = document.paths ?? {};
  const usedIds = new Set<string>();

  for (const [path, pathItem] of Object.entries(paths)) {
    if (!pathItem) continue;

    for (const method of HTTP_METHODS) {
      const operation = (pathItem as Record<string, unknown>)[method] as
        (OperationLike & Record<string, unknown>) | undefined;
      if (!operation) continue;

      const key = `${method.toUpperCase()} ${path}`;
      const operationId = OPERATION_IDS[key];
      if (!operationId) {
        throw new Error(`Missing OpenAPI operationId for ${key}`);
      }
      if (usedIds.has(operationId)) {
        throw new Error(`Duplicate OpenAPI operationId ${operationId}`);
      }
      usedIds.add(operationId);

      const rest: Record<string, unknown> = { ...operation };
      const existingDescription =
        typeof rest.description === 'string' ? rest.description : undefined;
      const summary =
        typeof rest.summary === 'string' ? rest.summary : undefined;
      delete rest.description;
      delete rest.summary;
      delete rest.operationId;

      const description =
        existingDescription ?? summary ?? `${method.toUpperCase()} ${path}`;
      const reordered: Record<string, unknown> = {
        description,
        operationId,
      };
      if (summary !== undefined) {
        reordered.summary = summary;
      }
      Object.assign(reordered, rest);

      (pathItem as Record<string, unknown>)[method] = reordered;
    }
  }

  return document;
}
