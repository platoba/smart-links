import { FastifyRequest, FastifyReply } from 'fastify';
import { queryOne } from '../db';

export interface AuthUser {
  id: number;
  email: string;
  plan: string;
}

export async function authenticate(req: FastifyRequest, reply: FastifyReply): Promise<void> {
  const apiKey = req.headers['x-api-key'] as string || req.headers['authorization']?.replace('Bearer ', '');

  if (!apiKey) {
    reply.code(401).send({ error: 'Missing API key. Use X-Api-Key header.' });
    return;
  }

  const user = await queryOne<AuthUser>(
    'SELECT id, email, plan FROM s2.users WHERE api_key = $1',
    [apiKey]
  );

  if (!user) {
    reply.code(401).send({ error: 'Invalid API key.' });
    return;
  }

  (req as any).user = user;
}
