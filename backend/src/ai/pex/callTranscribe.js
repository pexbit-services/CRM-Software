import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { env } from '../../config/env.js';

const fixtures = JSON.parse(
  readFileSync(
    join(
      dirname(fileURLToPath(import.meta.url)),
      '../../../tests/fixtures/pex-call-transcripts.json'
    ),
    'utf8'
  )
);

export const transcribeControl = { failNext: false, calls: 0 };

function mockAllowed() {
  return process.env.NODE_ENV === 'test' || env.pexTranscribeProvider === 'mock';
}

export async function transcribeCallAudio({ call, fixtureKey }) {
  transcribeControl.calls += 1;
  if (transcribeControl.failNext) {
    transcribeControl.failNext = false;
    throw new Error('Transcription failed');
  }
  if (mockAllowed()) {
    const key = fixtureKey || 'en';
    const row = fixtures[key] || fixtures.en;
    return {
      language: row.language,
      confidence: row.confidence,
      text: row.text,
      segments: [{ start: 0, end: call?.durationSeconds || 0, text: row.text }],
    };
  }
  if (env.pexTranscribeProvider !== 'aws') {
    throw new Error('Transcription is not configured');
  }
  if (!call?.recordingKey || !env.recordingsBucket) {
    throw new Error('Recording is not available');
  }
  return transcribeWithAws(call);
}

async function transcribeWithAws(call) {
  const { TranscribeClient, StartTranscriptionJobCommand, GetTranscriptionJobCommand } =
    await import('@aws-sdk/client-transcribe');
  const client = new TranscribeClient({ region: env.awsRegion });
  const jobName = `pex-${call.companyId}-${call.id}`.slice(0, 200);
  const mediaUri = `s3://${env.recordingsBucket}/${call.recordingKey}`;
  await client.send(
    new StartTranscriptionJobCommand({
      TranscriptionJobName: jobName,
      Media: { MediaFileUri: mediaUri },
      IdentifyMultipleLanguages: true,
      LanguageOptions: ['en-IN', 'hi-IN'],
    })
  );
  const started = Date.now();
  while (Date.now() - started < 8 * 60 * 1000) {
    const current = await client.send(
      new GetTranscriptionJobCommand({ TranscriptionJobName: jobName })
    );
    const status = current.TranscriptionJob?.TranscriptionJobStatus;
    if (status === 'FAILED') throw new Error('Transcription failed');
    if (status === 'COMPLETED') {
      const uri = current.TranscriptionJob?.Transcript?.TranscriptFileUri;
      const res = await fetch(uri);
      const body = await res.json();
      const text = body?.results?.transcripts?.[0]?.transcript || '';
      const language =
        current.TranscriptionJob?.LanguageCode ||
        body?.results?.language_code ||
        body?.results?.language_codes?.[0]?.language_code ||
        null;
      return {
        language,
        confidence: null,
        text,
        segments: body?.results?.items || [],
      };
    }
    await new Promise((resolve) => setTimeout(resolve, 4000));
  }
  throw new Error('Transcription timed out');
}
