import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { AuthIdentity } from '../../auth/repository.js';
import type { AuthService } from '../../auth/service.js';
import { unauthenticated } from '../../auth/service.js';
import { ApiError } from '../../shared/errors.js';
import { ledgerDocumentation, ledgerSchemas } from './schemas.js';
import type { LedgerRepository, MovementFilter } from './contracts.js';
import { categoryName, civilRange, description, movementType, newMovement, occurredAt, positiveCents, decimalFromCents, resourceId, type NewMovement } from './values.js';
import { operationFingerprint } from './operation-fingerprint.js';

function invalid(): never { throw new ApiError(422, 'VALIDATION_ERROR', 'Revisa los campos indicados.'); }
type CategoryQuery = { type?: 'income' | 'expense'; active?: 'true' | 'false'; limit?: string; cursor?: string };
type MovementQuery = { from?: string; to?: string; type?: 'income' | 'expense'; category_id?: string; q?: string; limit?: string; cursor?: string };
type CategoryBody = { name: string; type: 'income' | 'expense' };
export function registerLedgerRoutes(app: FastifyInstance, auth: AuthService, repository: LedgerRepository): void {
  const identities = new WeakMap<FastifyRequest, AuthIdentity>();
  const authenticate = async (request: FastifyRequest) => { identities.set(request, await auth.authenticate(request.headers.authorization)); };
  const identity = (request: FastifyRequest) => identities.get(request) ?? (() => { throw unauthenticated(); })();
  const config = (key: keyof typeof ledgerSchemas) => ({ rateLimit: { max: 120, timeWindow: 60000 }, documentation: ledgerDocumentation[key] });
  const noBody = (request: FastifyRequest) => { if (request.body !== undefined) invalid(); };
  app.get<{ Querystring: CategoryQuery }>('/v1/categories', {
    onRequest: authenticate, schema: ledgerSchemas.categories, config: config('categories'),
  }, async request => {
    noBody(request);
    const { type, active, limit, cursor } = request.query;
    return repository.categories(identity(request), { limit: limit === undefined ? 50 : Number(limit),
      ...(type === undefined ? {} : { type: movementType(type) }), ...(active === undefined ? {} : { active: active === 'true' }),
      ...(cursor === undefined ? {} : { cursor }) });
  });
  app.post<{ Body: CategoryBody }>('/v1/categories', {
    onRequest: authenticate, schema: ledgerSchemas.createCategory, config: config('createCategory'),
  }, async (request, reply) => reply.code(201).send({ data: await repository.createCategory(identity(request), {
    name: categoryName(request.body.name), type: movementType(request.body.type),
  }) }));
  app.patch<{ Params: { id: string }; Body: { name?: string; active?: boolean } }>('/v1/categories/:id', {
    onRequest: authenticate, schema: ledgerSchemas.updateCategory, config: config('updateCategory'),
  }, async request => ({ data: await repository.updateCategory(identity(request), resourceId(request.params.id), {
    ...(request.body.name === undefined ? {} : { name: categoryName(request.body.name) }),
    ...(request.body.active === undefined ? {} : { active: request.body.active }),
  }) }));
  app.delete<{ Params: { id: string } }>('/v1/categories/:id', {
    onRequest: authenticate, schema: ledgerSchemas.deleteCategory, config: config('deleteCategory'),
  }, async (request, reply) => {
    noBody(request); await repository.deleteCategory(identity(request), resourceId(request.params.id));
    return reply.code(204).send();
  });
  app.post<{ Params: { id: string }; Body: { replacement_category_id: string; confirm: true } }>('/v1/categories/:id/reassign', {
    onRequest: authenticate, schema: ledgerSchemas.reassignCategory, config: config('reassignCategory'),
  }, async (request, reply) => {
    const id = resourceId(request.params.id);
    await repository.reassignCategory(identity(request), resourceId(request.headers['idempotency-key']),
      operationFingerprint('POST', `/v1/categories/${id}/reassign`, { ...request.body }), id,
      resourceId(request.body.replacement_category_id));
    return reply.code(204).send();
  });
  app.get<{ Querystring: MovementQuery }>('/v1/transactions', {
    onRequest: authenticate, schema: ledgerSchemas.movements, config: config('movements'),
  }, async request => {
    noBody(request);
    const { from, to, type, category_id, q, limit, cursor } = request.query;
    if (q !== undefined && (description(q) !== q || [...q].length > 100)) invalid();
    const filter: MovementFilter = { ...civilRange(from, to), limit: limit === undefined ? 50 : Number(limit),
      ...(type === undefined ? {} : { type: movementType(type) }), ...(category_id === undefined ? {} : { category_id: resourceId(category_id) }),
      ...(q === undefined ? {} : { q }), ...(cursor === undefined ? {} : { cursor }) };
    return repository.movements(identity(request), filter);
  });
  app.get<{ Params: { id: string } }>('/v1/transactions/:id', {
    onRequest: authenticate, schema: ledgerSchemas.movement, config: config('movement'),
  }, async request => { noBody(request); return { data: await repository.movement(identity(request), resourceId(request.params.id)) }; });
  app.post<{ Body: NewMovement }>('/v1/transactions', {
    onRequest: authenticate, schema: ledgerSchemas.createMovement, config: config('createMovement'),
  }, async (request, reply) => {
    const input = newMovement(request.body);
    const result = await repository.writeMovement(identity(request), resourceId(request.headers['idempotency-key']),
      operationFingerprint('POST', '/v1/transactions', { ...request.body }), { method: 'POST', input });
    return reply.code(result.status).send(result.body ?? undefined);
  });
  app.patch<{ Params: { id: string }; Body: Partial<NewMovement> }>('/v1/transactions/:id', {
    onRequest: authenticate, schema: ledgerSchemas.updateMovement, config: config('updateMovement'),
  }, async (request, reply) => {
    const id = resourceId(request.params.id), body = request.body;
    const patch: Partial<NewMovement> = {
      ...(body.type === undefined ? {} : { type: movementType(body.type) }),
      ...(body.amount === undefined ? {} : { amount: decimalFromCents(positiveCents(body.amount)) }),
      ...(body.category_id === undefined ? {} : { category_id: resourceId(body.category_id) }),
      ...(body.occurred_at === undefined ? {} : { occurred_at: occurredAt(body.occurred_at) }),
      ...(body.description === undefined ? {} : { description: description(body.description) }),
    };
    const result = await repository.writeMovement(identity(request), resourceId(request.headers['idempotency-key']),
      operationFingerprint('PATCH', `/v1/transactions/${id}`, { ...body }), { method: 'PATCH', id, patch });
    return reply.code(result.status).send(result.body ?? undefined);
  });
  app.delete<{ Params: { id: string } }>('/v1/transactions/:id', {
    onRequest: authenticate, schema: ledgerSchemas.deleteMovement, config: config('deleteMovement'),
  }, async (request, reply) => {
    noBody(request);
    const id = resourceId(request.params.id);
    const result = await repository.writeMovement(identity(request), resourceId(request.headers['idempotency-key']),
      operationFingerprint('DELETE', `/v1/transactions/${id}`, null), { method: 'DELETE', id });
    return reply.code(result.status).send(result.body ?? undefined);
  });
}
