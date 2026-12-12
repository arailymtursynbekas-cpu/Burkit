import type { Config, Context } from '@netlify/functions';
import serverless from 'serverless-http';
import { createApiApp } from '../../server/createApiApp';
import { createNetlifyBlobsStorage } from '../../server/storage';

const app = createApiApp({
  storage: createNetlifyBlobsStorage('burkit-data'),
  pdfMode: 'netlify-redirect',
  isNetlify: true,
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found' });
});

const serverlessHandler = serverless(app);

export const config: Config = {
  path: '/api/*',
};

export default async function handler(req: Request, context: Context): Promise<Response> {
  const url = new URL(req.url);
  const headersObj: Record<string, string> = {};
  req.headers.forEach((value, key) => {
    headersObj[key.toLowerCase()] = value;
  });

  if (!headersObj['x-forwarded-proto']) {
    headersObj['x-forwarded-proto'] = url.protocol.replace(':', '') || 'https';
  }
  if (context?.ip && !headersObj['x-nf-client-connection-ip']) {
    headersObj['x-nf-client-connection-ip'] = context.ip;
  }

  let bodyText: string | null = null;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    bodyText = await req.text();
  }

  const queryStringParameters: Record<string, string> = {};
  const multiValueQueryStringParameters: Record<string, string[]> = {};
  url.searchParams.forEach((value, key) => {
    queryStringParameters[key] = value;
    if (!multiValueQueryStringParameters[key]) {
      multiValueQueryStringParameters[key] = [];
    }
    multiValueQueryStringParameters[key].push(value);
  });

  const normalizedPath = url.pathname.startsWith('/.netlify/functions/api')
    ? '/api' + (url.pathname.slice('/.netlify/functions/api'.length) || '')
    : url.pathname;

  const lambdaEvent = {
    httpMethod: req.method,
    path: normalizedPath,
    rawUrl: req.url,
    rawQuery: url.search.startsWith('?') ? url.search.slice(1) : url.search,
    headers: headersObj,
    multiValueHeaders: Object.fromEntries(
      Object.entries(headersObj).map(([k, v]) => [k, [v]])
    ),
    queryStringParameters,
    multiValueQueryStringParameters,
    body: bodyText,
    isBase64Encoded: false,
  };

  const result = (await serverlessHandler(lambdaEvent, {})) as {
    statusCode?: number;
    headers?: Record<string, string | number | boolean>;
    multiValueHeaders?: Record<string, Array<string | number | boolean>>;
    body?: string;
    isBase64Encoded?: boolean;
  };

  const responseHeaders = new Headers();
  if (result.headers) {
    for (const [k, v] of Object.entries(result.headers)) {
      if (v !== undefined) {
        responseHeaders.set(k, String(v));
      }
    }
  }
  if (result.multiValueHeaders) {
    for (const [k, values] of Object.entries(result.multiValueHeaders)) {
      if (Array.isArray(values)) {
        responseHeaders.delete(k);
        for (const v of values) {
          responseHeaders.append(k, String(v));
        }
      }
    }
  }

  const status = result.statusCode ?? 200;
  const responseBody =
    status === 204 || status === 304
      ? null
      : result.isBase64Encoded && result.body
        ? Buffer.from(result.body, 'base64')
        : (result.body ?? '');

  return new Response(responseBody, {
    status,
    headers: responseHeaders,
  });
}
