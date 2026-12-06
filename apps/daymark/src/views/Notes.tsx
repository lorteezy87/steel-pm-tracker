import { useState } from "react";
import { AREA_OPTIONS, Segmented } from "../components/common";
import { Icon } from "../components/Icon";
import { addNote, deleteNote, inArea, updateNote, useStore } from "../lib/store";
import type { Area } from "../lib/types";
import { toast } from "../lib/ui";

export function Notes() {
  const s = useStore();
  const notes = s.notes.filter((n) => inArea(s, n)).sort((a, b) => b.updatedAt - a.updatedAt);
  const [id, setId] = useState<string | null>(window.innerWidth > 760 ? notes[0]?.id ?? null : null);
  const note = notes.find((n) => n.id === id);
  return (
    <div className="page">
      <header className="view-head">
        <div>
          <h1>Notes</h1>
          <p className="sub">Changes save as you type.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setId(addNote().id)}><Icon name="plus" size={16} />New note</button>
      </header>
      <div className={`notes${note ? " has-note" : ""}`}>
        <ul className="note-list">
          {notes.length === 0 && <p className="empty">No notes yet. Start one for meeting notes, lists or a plan.</p>}
          {notes.map((n) => (
            <li key={n.id}>
              <button aria-current={n.id === id} onClick={() => setId(n.id)}>
                <b>{n.title || "Untitled note"}</b>
                <span>{n.body.split("\n")[0] || "Empty"}</span>
                <span className={`area area-${n.area}`}>{n.area === "work" ? "Work" : "Personal"}</span>
              </button>
            </li>
          ))}
        </ul>
        {note ? (
          <div className="note-editor">
            <div className="note-bar">
              <button className="btn btn-quiet note-back" onClick={() => setId(null)}><Icon name="left" size={16} />All notes</button>
              <Segmented label="Area" value={note.area} options={AREA_OPTIONS.slice(1) as [Area, string][]} onChange={(area) => updateNote(note.id, { area })} />
              <button className="btn btn-danger" onClick={() => (deleteNote(note.id), setId(null), toast("Note deleted", true))}><Icon name="trash" size={16} />Delete</button>
            </div>
            <input className="note-title" value={note.title} onChange={(e) => updateNote(note.id, { title: e.target.value })} placeholder="Untitled note" aria-label="Note title" />
            <textarea value={note.body} onChange={(e) => updateNote(note.id, { body: e.target.value })} placeholder="Write here" aria-label="Note text" />
          </div>
        ) : (
          <div className="note-editor is-empty"><p className="empty">Choose a note, or start a new one.</p></div>
        )}
      </div>
    </div>
  );
}
