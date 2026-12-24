import { OpenAPIObject } from '@nestjs/swagger';
import { applyApiOperationIds, OPERATION_IDS } from './operation-id';

function documentWith(
  paths: Record<string, Record<string, unknown>>,
): OpenAPIObject {
  return {
    openapi: '3.0.0',
    info: { title: 'Test API', version: '1.0.0' },
    paths,
  };
}

describe('applyApiOperationIds', () => {
  it('assigns camelCase operationIds and emits description before operationId', () => {
    const document = documentWith({
      '/users': {
        get: {
          summary: 'List users',
          responses: { '200': { description: 'OK' } },
        },
      },
      '/paid-subscriptions/{reference}/cancel': {
        post: {
          description: 'Cancel a recurring subscription',
          responses: { '201': { description: 'Cancelled' } },
        },
      },
    });

    const result = applyApiOperationIds(document);

    const usersGet = result.paths?.['/users']?.get as unknown as Record<
      string,
      unknown
    >;
    expect(usersGet.operationId).toBe('getUsers');
    expect(usersGet.description).toBe('List users');
    expect(Object.keys(usersGet).slice(0, 2)).toEqual([
      'description',
      'operationId',
    ]);

    const cancel = result.paths?.['/paid-subscriptions/{reference}/cancel']
      ?.post as unknown as Record<string, unknown>;
    expect(cancel.operationId).toBe('cancelPaidSubscription');
    expect(cancel.description).toBe('Cancel a recurring subscription');
    expect(Object.keys(cancel).slice(0, 2)).toEqual([
      'description',
      'operationId',
    ]);
  });

  it('throws when a route is missing an explicit operationId', () => {
    const document = documentWith({
      '/unknown': {
        get: { responses: { '200': { description: 'OK' } } },
      },
    });

    expect(() => applyApiOperationIds(document)).toThrow(
      'Missing OpenAPI operationId for GET /unknown',
    );
  });

  it('keeps operationIds unique and camelCase', () => {
    const ids = Object.values(OPERATION_IDS);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(id).toMatch(/^[a-z][A-Za-z0-9]*$/);
    }
  });
});
