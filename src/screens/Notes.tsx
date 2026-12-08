import { useState } from 'react';
import { ActionsRow, Packet } from '../components/Packet';
import { loadNotes, saveNotes } from '../lib/storage';
import { shortDate } from '../lib/dates';

const EDITED_KEY = 'bodark.notes-edited.v1';

export function Notes() {
  const [notes, setNotes] = useState(loadNotes);
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState(false);
  const [edited, setEdited] = useState<string | null>(() => localStorage.getItem(EDITED_KEY));

  const save = () => {
    saveNotes(draft);
    setNotes(draft);
    const stamp = new Date().toISOString();
    localStorage.setItem(EDITED_KEY, stamp);
    setEdited(stamp);
    setEditing(false);
  };

  return (
    <>
      <ActionsRow status={editing ? 'Editing' : edited ? `Last edited ${shortDate(new Date(edited))}` : 'Notes'}>
        {editing ? (
          <>
            <button type="button" className="btn outline" onClick={() => setEditing(false)}>Cancel</button>
            <button type="button" className="btn primary" onClick={save}>Save</button>
          </>
        ) : (
          <button type="button" className="btn outline" onClick={() => { setDraft(notes); setEditing(true); }}>Edit</button>
        )}
      </ActionsRow>
      <Packet className={`notes-sheet ${editing ? 'editing' : ''}`} label="Notes">
        {editing ? (
          <textarea className="notes-textarea" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write your garden notes here." autoFocus aria-label="Garden notes" />
        ) : notes ? (
          <p className="notes-text">{notes}</p>
        ) : (
          <p className="empty">No notes yet. Tap Edit to start writing.</p>
        )}
      </Packet>
    </>
  );
}
