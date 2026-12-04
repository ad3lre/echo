import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { toInstancePolicyPublic } from '../../../../../contracts/instancePolicy';
import { config } from '../../config';
import { getInstancePolicy } from '../../config/instancePolicy';

export default async function systemInstancePolicyRoutes(
  fastify: FastifyInstance,
): Promise<void> {
  fastify.get(
    '/system/instance-policy',
    async (_req: FastifyRequest, reply: FastifyReply) => {
      const payload = {
        ...toInstancePolicyPublic(getInstancePolicy()),
        features: {
          dmVoiceE2eeEnabled: config.dmVoiceE2eeEnabled,
          guildVoiceE2eeEnabled: config.guildVoiceE2eeEnabled,
          e2eeDevicesEnabled: config.e2eeDevicesEnabled,
        },
      };
      reply.header('Cache-Control', 'public, max-age=30');
      return reply.send(payload);
    },
  );
}
