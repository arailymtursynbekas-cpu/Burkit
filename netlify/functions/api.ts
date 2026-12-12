import type { Handler, HandlerResponse } from '@netlify/functions';
import { connectLambda } from '@netlify/blobs';
import serverless from 'serverless-http';
import { createApiApp } from '../../server/createApiApp';
import { createNetlifyBlobsStorage } from '../../server/storage';

const app = createApiApp({
  storage: createNetlifyBlobsStorage('burkit-data'),
  pdfMode: 'netlify-redirect',
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found' });
});

const serverlessHandler = serverless(app);

export const handler: Handler = async (event, context): Promise<HandlerResponse> => {
  const rawEvent = event as unknown as {
    blobs?: string;
    headers?: Record<string, string>;
    path?: string;
  };
  if (typeof rawEvent.blobs === 'string' && rawEvent.blobs.length > 0 && rawEvent.headers) {
    connectLambda({ blobs: rawEvent.blobs, headers: rawEvent.headers });
  }

  const normalizedEvent = {
    ...event,
    path:
      typeof event.path === 'string' && event.path.startsWith('/.netlify/functions/api')
        ? '/api' + (event.path.slice('/.netlify/functions/api'.length) || '')
        : event.path,
  };

  const result = (await serverlessHandler(normalizedEvent, context)) as HandlerResponse | undefined;
  return result ?? { statusCode: 500, body: JSON.stringify({ error: 'Empty response' }) };
};
