import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { AuthIdentity } from '../../auth/repository.js';
import { unauthenticated, type AuthService } from '../../auth/service.js';
import { ApiError } from '../../shared/errors.js';
import { decimalFromCents, resourceId } from '../ledger/values.js';
import { operationFingerprint, type JsonValue } from '../ledger/operation-fingerprint.js';
import { budgetCents, budgetMonth, newBudget, newGoal, newGoalEntry, goalPatch, type NewBudget, type NewGoal, type NewGoalEntry } from './values.js';
import { planningSchemas, planningDocumentation } from './schemas.js';
import type { PlanningOperation, PlanningRepository, ListFilter, GoalPatch, Preferences } from './contracts.js';

type Query = { limit?: string; cursor?: string; month?: string; unread?: 'true' | 'false' };
type Id = { id: string };
export function registerPlanningRoutes(app: FastifyInstance, auth: AuthService, repository: PlanningRepository,
  receiptAvailable: () => boolean = () => false, aiAvailable: (identity: AuthIdentity) => boolean = () => false): void {
  const identities = new WeakMap<FastifyRequest, AuthIdentity>();
  const authenticate = async (request: FastifyRequest) => { identities.set(request, await auth.authenticate(request.headers.authorization)); };
  const identity = (request: FastifyRequest) => identities.get(request) ?? (() => { throw unauthenticated(); })();
  const options = (key: keyof typeof planningSchemas) => ({ onRequest: authenticate, schema: planningSchemas[key],
    config: { rateLimit: { max: 120, timeWindow: 60000 }, documentation: planningDocumentation[key] } });
  const noBody = (request: FastifyRequest) => {
    if (request.body !== undefined || Number(request.headers['content-length'] ?? 0) > 0
      || request.headers['transfer-encoding'] !== undefined) throw new ApiError(422, 'VALIDATION_ERROR', 'La solicitud no admite cuerpo.');
  };
  const filter = (query: Query): ListFilter => ({ limit: query.limit === undefined ? 50 : Number(query.limit),
    ...(query.cursor === undefined ? {} : { cursor: query.cursor }) });
  const write = (request: FastifyRequest, path: string, operation: PlanningOperation) =>
    repository.write(identity(request), resourceId(request.headers['idempotency-key']),
      operationFingerprint(operation.method, path, (request.body ?? null) as JsonValue), operation);
  app.get('/v1/me/preferences', options('preferences'), async request => {
    noBody(request); return { data: { ...await repository.preferences(identity(request)), receipt_available: receiptAvailable(), ai_available: aiAvailable(identity(request)) } };
  });
  app.patch<{ Body: Partial<Preferences> }>('/v1/me/preferences', options('updatePreferences'), async request =>
    ({ data: { ...await repository.preferences(identity(request), request.body), receipt_available: receiptAvailable(), ai_available: aiAvailable(identity(request)) } }));
  app.get<{ Querystring: Query }>('/v1/budgets', options('budgets'), async request => {
    noBody(request); return repository.budgets(identity(request), { ...filter(request.query), month: budgetMonth(request.query.month) });
  });
  app.get<{ Params: Id }>('/v1/budgets/:id', options('budget'), async request => {
    noBody(request); return { data: await repository.budget(identity(request), resourceId(request.params.id)) };
  });
  app.post<{ Body: NewBudget }>('/v1/budgets', options('createBudget'), async (request, reply) => {
    const result = await write(request, '/v1/budgets', { kind: 'budget', method: 'POST', input: newBudget(request.body) });
    return reply.code(result.status).send(result.body ?? undefined);
  });
  app.patch<{ Params: Id; Body: { amount: string } }>('/v1/budgets/:id', options('updateBudget'), async (request, reply) => {
    const id = resourceId(request.params.id);
    const result = await write(request, `/v1/budgets/${id}`, { kind: 'budget', method: 'PATCH', id,
      amount: decimalFromCents(budgetCents(request.body.amount)) });
    return reply.code(result.status).send(result.body ?? undefined);
  });
  app.delete<{ Params: Id }>('/v1/budgets/:id', options('deleteBudget'), async (request, reply) => {
    noBody(request); const id = resourceId(request.params.id);
    const result = await write(request, `/v1/budgets/${id}`, { kind: 'budget', method: 'DELETE', id });
    return reply.code(result.status).send();
  });
  app.get<{ Querystring: Query }>('/v1/goals', options('goals'), async request => {
    noBody(request); return repository.goals(identity(request), filter(request.query));
  });
  app.get<{ Params: Id }>('/v1/goals/:id', options('goal'), async request => {
    noBody(request); return { data: await repository.goal(identity(request), resourceId(request.params.id)) };
  });
  app.post<{ Body: NewGoal }>('/v1/goals', options('createGoal'), async (request, reply) => {
    const result = await write(request, '/v1/goals', { kind: 'goal', method: 'POST', input: newGoal(request.body) });
    return reply.code(result.status).send(result.body ?? undefined);
  });
  app.patch<{ Params: Id; Body: GoalPatch }>('/v1/goals/:id', options('updateGoal'), async (request, reply) => {
    const id = resourceId(request.params.id);
    const result = await write(request, `/v1/goals/${id}`, { kind: 'goal', method: 'PATCH', id, patch: goalPatch(request.body) });
    return reply.code(result.status).send(result.body ?? undefined);
  });
  app.delete<{ Params: Id }>('/v1/goals/:id', options('deleteGoal'), async (request, reply) => {
    noBody(request); const id = resourceId(request.params.id);
    const result = await write(request, `/v1/goals/${id}`, { kind: 'goal', method: 'DELETE', id });
    return reply.code(result.status).send();
  });
  app.get<{ Params: Id; Querystring: Query }>('/v1/goals/:id/entries', options('entries'), async request => {
    noBody(request); return repository.entries(identity(request), resourceId(request.params.id), filter(request.query));
  });
  app.post<{ Params: Id; Body: NewGoalEntry }>('/v1/goals/:id/entries', options('createEntry'), async (request, reply) => {
    const goalId = resourceId(request.params.id);
    const result = await write(request, `/v1/goals/${goalId}/entries`, { kind: 'entry', method: 'POST', goalId, input: newGoalEntry(request.body) });
    return reply.code(result.status).send(result.body ?? undefined);
  });
  app.get<{ Querystring: Query }>('/v1/notifications', options('notifications'), async request => {
    noBody(request); return repository.notifications(identity(request), { ...filter(request.query),
      ...(request.query.unread === undefined ? {} : { unread: request.query.unread === 'true' }) });
  });
  app.patch<{ Params: Id; Body: { read: true } }>('/v1/notifications/:id', options('markRead'), async request =>
    ({ data: await repository.markRead(identity(request), resourceId(request.params.id)) }));
}
