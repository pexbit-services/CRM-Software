import { useState } from 'react';
import { aiApi, leadsApi } from '../../api';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../utils/apiError';

export default function CallSummaryPanel({ call, leadId, onChanged }) {
  const toast = useToast();
  const summary = call?.pexSummary;
  const [transcript, setTranscript] = useState('');
  const [correction, setCorrection] = useState('');
  const [busy, setBusy] = useState(false);

  if (!summary) return null;

  const openTranscript = async () => {
    try {
      const res = await aiApi.pexCallTranscript(call.id);
      setTranscript(res.data?.data?.text || '');
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          'Something went wrong. Please try again later or contact Pexbit (infopexbit@gmail.com).'
        )
      );
    }
  };

  const vote = async (value) => {
    try {
      await aiApi.pexCallSummaryFeedback(summary.id, { vote: value });
      toast.success('Thanks for the feedback');
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          'Something went wrong. Please try again later or contact Pexbit (infopexbit@gmail.com).'
        )
      );
    }
  };

  const saveCorrection = async () => {
    if (!correction.trim()) return;
    setBusy(true);
    try {
      await aiApi.pexCallSummaryFeedback(summary.id, {
        correction: { shortSummary: correction.trim() },
      });
      toast.success('Summary correction saved');
      setCorrection('');
      onChanged?.();
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          'Something went wrong. Please try again later or contact Pexbit (infopexbit@gmail.com).'
        )
      );
    } finally {
      setBusy(false);
    }
  };

  const confirmFollowUp = async (item) => {
    if (!leadId) return;
    setBusy(true);
    try {
      const when = new Date(Date.now() + 24 * 60 * 60 * 1000);
      await leadsApi.addFollowUp(leadId, {
        scheduledAt: when.toISOString(),
        remarks: item.remarks || 'Follow-up suggested from the call summary',
      });
      toast.success('Follow-up scheduled');
      onChanged?.();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not save the follow-up'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3 text-sm">
      <p className="text-main">{summary.shortSummary}</p>
      {summary.customerRequest ? (
        <p className="text-muted mt-1">Request: {summary.customerRequest}</p>
      ) : null}
      {summary.objections ? <p className="text-muted">Objections: {summary.objections}</p> : null}
      {summary.mood ? <p className="text-muted">Mood: {summary.mood}</p> : null}
      {summary.nextStep ? <p className="text-muted">Next step: {summary.nextStep}</p> : null}
      <button type="button" className="btn-secondary mt-2" onClick={openTranscript}>
        View transcript
      </button>
      {transcript ? <p className="mt-2 whitespace-pre-wrap text-main">{transcript}</p> : null}
      <div className="pex-ai-feedback mt-2">
        <button type="button" onClick={() => vote('up')}>
          Helpful
        </button>
        <button type="button" onClick={() => vote('down')}>
          Not helpful
        </button>
      </div>
      <label className="block mt-2 text-muted">
        Correct this summary
        <textarea
          className="input mt-1"
          rows={2}
          value={correction}
          onChange={(e) => setCorrection(e.target.value)}
        />
      </label>
      <button type="button" className="btn-secondary mt-2" onClick={saveCorrection} disabled={busy}>
        Save correction
      </button>
      {(summary.suggestedFollowUps || []).map((item, index) => (
        <div key={`${item.remarks || 'follow'}-${index}`} className="mt-2">
          <p>{item.remarks}</p>
          <button
            type="button"
            className="btn-primary mt-1"
            disabled={busy}
            onClick={() => confirmFollowUp(item)}
          >
            Confirm follow-up
          </button>
        </div>
      ))}
    </div>
  );
}
