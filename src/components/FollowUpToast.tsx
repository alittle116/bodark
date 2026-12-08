import { FollowUpToast as Toast } from '../lib/useAppData';

export function FollowUpToast({ toast, onUndo, onChange }: { toast: Toast; onUndo: () => void; onChange: () => void }) {
  return (
    <div className="follow-toast" role="status" aria-live="polite">
      <p className="follow-title">Follow-up scheduled</p>
      <p className="follow-body">{toast.message}</p>
      <div className="follow-actions">
        <button type="button" className="btn outline" onClick={onUndo}>Undo</button>
        <button type="button" className="btn outline" onClick={onChange}>Change</button>
      </div>
    </div>
  );
}
