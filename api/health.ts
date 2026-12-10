type HealthResponse = {
  status: (code: number) => HealthResponse;
  json: (body: { ok: boolean; time: string }) => void;
};

export default function handler(_request: unknown, response: HealthResponse) {
  response.status(200).json({ ok: true, time: new Date().toISOString() });
}
