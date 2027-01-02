import {useState} from 'react';
import {Link, useParams} from 'react-router-dom';
import {ArrowLeft} from 'lucide-react';
import {formsApi, useFormsData} from '../../forms/formsApi';
import type {SubmissionStatus} from '../../forms/formTypes';
import {Badge, PageHeader, cx, inputCls, type Tone} from '../ui';

const statusTone: Record<SubmissionStatus, Tone> = {new: 'blue', read: 'neutral', archived: 'amber'};

export default function FormResponses() {
  const {id = ''} = useParams();
  const {data, loading, error, reload} = useFormsData(
    () => Promise.all([formsApi.getForm(id), formsApi.listSubmissions(id)]),
    [id],
  );
  const [actionError, setActionError] = useState('');
  const [saving, setSaving] = useState('');
  const [deleting, setDeleting] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const form = data?.[0];
  const submissions = data?.[1] ?? [];

  async function updateStatus(submissionId: string, status: SubmissionStatus) {
    setSaving(submissionId);
    setActionError('');
    try {
      await formsApi.setSubmissionStatus(submissionId, status);
      reload();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not update the response.');
    } finally {
      setSaving('');
    }
  }

  async function deleteResponse(submissionId: string) {
    setDeleting(submissionId);
    setDeleteError('');
    try {
      await formsApi.deleteSubmission(submissionId);
      reload();
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Could not delete the response.');
    } finally {
      setDeleting('');
    }
  }

  return <>
    <Link to="/admin/forms" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900">
      <ArrowLeft size={16} aria-hidden="true"/>Back to forms
    </Link>
    <PageHeader title={form ? `Responses · ${form.title}` : 'Form responses'} description="Review submitted answers and update their status."/>
    {(error || actionError || deleteError) && <p role="alert" className="mb-5 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error || actionError || deleteError}</p>}
    {loading ? <p role="status" className="py-16 text-center text-sm text-slate-500">Loading responses…</p>
      : !form ? <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">This form could not be found.</p>
      : !submissions.length ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center"><h2 className="text-base font-semibold text-slate-900">No responses yet.</h2><p className="mt-2 text-sm text-slate-500">Responses will appear here after someone submits this form.</p></div>
      : <div className="grid gap-4">{submissions.map(submission => <article key={submission.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2"><Badge tone={statusTone[submission.status]}>{submission.status}</Badge><time className="text-xs text-slate-500" dateTime={submission.createdAt}>{new Date(submission.createdAt).toLocaleString()}</time></div>
          <label className="flex items-center gap-2 text-xs text-slate-500">Status
            <select aria-label={`Status for response from ${new Date(submission.createdAt).toLocaleString()}`} value={submission.status} disabled={saving === submission.id} onChange={event => updateStatus(submission.id, event.target.value as SubmissionStatus)} className={cx(inputCls, 'w-auto py-1.5 text-xs capitalize')}>
              <option value="new">New</option><option value="read">Read</option><option value="archived">Archived</option>
            </select>
          </label>
        </header>
        {(submission.service || submission.item || submission.source) && <p className="mt-3 text-xs text-slate-500">{[submission.service, submission.item, submission.source].filter(Boolean).join(' · ')}</p>}
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">{form.fields.filter(field => submission.answers[field.id] !== undefined).map(field => {
          const answer = submission.answers[field.id];
          return <div key={field.id} className="min-w-0"><dt className="text-xs font-semibold text-slate-500">{field.label}</dt><dd className="mt-1 break-words whitespace-pre-wrap text-sm text-slate-800">{Array.isArray(answer) ? answer.join(', ') : answer || '—'}</dd></div>;
        })}</dl>
        <footer className="mt-4 flex justify-end border-t border-slate-100 pt-3">
          <button type="button" disabled={deleting === submission.id} onClick={() => {
            if (window.confirm('Delete this response permanently?')) void deleteResponse(submission.id);
          }} className="rounded-lg px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50">
            {deleting === submission.id ? 'Deleting…' : 'Delete response'}
          </button>
        </footer>
      </article>)}</div>}
  </>;
}
