'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth/AuthProvider';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface SystemActor {
  id: string;
  name: string;
  image_url: string;
  cover_url: string | null;
  gender: string;
  age_range: string;
  vertical: string;
  sort_order: number;
  active: boolean;
  featured: boolean;
  created_at: string;
}

const GENDER_OPTS = ['female', 'male'];
const AGE_OPTS = ['18-25', '25-35', '35+'];
const VERTICAL_OPTS = ['beauty', 'fitness', 'fashion', 'professional'];

function SortableRow({ actor, selected, onToggle, onEdit, onToggleActive, onToggleFeatured, onDelete }: {
  actor: SystemActor;
  selected: boolean;
  onToggle: (id: string) => void;
  onEdit: (a: SystemActor) => void;
  onToggleActive: (a: SystemActor) => void;
  onToggleFeatured: (a: SystemActor) => void;
  onDelete: (a: SystemActor) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: actor.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    borderBottom: '1px solid var(--border)',
  };

  return (
    <tr ref={setNodeRef} style={{ ...style, background: selected ? 'var(--surface-high)' : undefined }} data-inactive={!actor.active || undefined}>
      <td style={tdStyle}>
        <input type="checkbox" checked={selected} onChange={() => onToggle(actor.id)} style={{ cursor: 'pointer' }} />
      </td>
      <td style={tdStyle}>
        <button {...attributes} {...listeners} style={{ ...iconBtnStyle, cursor: 'grab', touchAction: 'none' }} title="Drag to reorder">
          &#x2630;
        </button>
      </td>
      <td style={tdStyle}>
        <img src={actor.cover_url || actor.image_url} alt="" style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 'var(--radius-sm)' }} />
      </td>
      <td style={tdStyle}>{actor.name}</td>
      <td style={{ ...tdStyle, textTransform: 'capitalize' }}>{actor.gender}</td>
      <td style={tdStyle}>{actor.age_range}</td>
      <td style={{ ...tdStyle, textTransform: 'capitalize' }}>{actor.vertical}</td>
      <td style={tdStyle}>
        <button onClick={() => onToggleActive(actor)} style={{ ...iconBtnStyle, color: actor.active ? 'var(--accent)' : 'var(--muted-2)' }}>
          {actor.active ? 'Yes' : 'No'}
        </button>
      </td>
      <td style={tdStyle}>
        <button onClick={() => onToggleFeatured(actor)} style={{ ...iconBtnStyle, color: actor.featured ? 'var(--accent)' : 'var(--muted-2)' }}>
          {actor.featured ? 'Yes' : 'No'}
        </button>
      </td>
      <td style={tdStyle}>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => onEdit(actor)} style={iconBtnStyle}>Edit</button>
          <button onClick={() => onDelete(actor)} style={{ ...iconBtnStyle, color: 'var(--error-500)' }}>Delete</button>
        </div>
      </td>
    </tr>
  );
}

export default function AdminActorsPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const [actors, setActors] = useState<SystemActor[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SystemActor | null>(null);
  const [form, setForm] = useState({ name: '', gender: 'female', age_range: '25-35', vertical: 'beauty' });
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const fetchActors = useCallback(async () => {
    const res = await fetch('/api/admin/actors');
    if (res.status === 403) { setForbidden(true); setLoading(false); return; }
    const data = await res.json();
    setActors(data.actors || []);
    setLoading(false);
  }, []);

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback(() => {
    setSelectedIds(prev => prev.size === actors.length ? new Set() : new Set(actors.map(a => a.id)));
  }, [actors]);

  const bulkDelete = useCallback(async () => {
    if (!confirm(`Delete ${selectedIds.size} actor(s)?`)) return;
    await Promise.all(
      Array.from(selectedIds).map(id => fetch(`/api/admin/actors/${id}`, { method: 'DELETE' }))
    );
    setSelectedIds(new Set());
    fetchActors();
  }, [selectedIds, fetchActors]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.replace('/');
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) fetchActors();
  }, [isAuthenticated, fetchActors]);

  const handleDragEnd = useCallback(async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIdx = actors.findIndex(a => a.id === active.id);
    const newIdx = actors.findIndex(a => a.id === over.id);
    const reordered = arrayMove(actors, oldIdx, newIdx);

    setActors(reordered);

    const items = reordered.map((a, i) => ({ id: a.id, sort_order: i }));
    await fetch('/api/admin/actors/reorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items }),
    });
  }, [actors]);

  const openAdd = () => {
    setEditing(null);
    setForm({ name: '', gender: 'female', age_range: '25-35', vertical: 'beauty' });
    setFile(null);
    setModalOpen(true);
  };

  const openEdit = (actor: SystemActor) => {
    setEditing(actor);
    setForm({ name: actor.name, gender: actor.gender, age_range: actor.age_range, vertical: actor.vertical });
    setFile(null);
    setModalOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editing) {
        await fetch(`/api/admin/actors/${editing.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
      } else {
        if (!file) return;
        const fd = new FormData();
        fd.append('file', file);
        fd.append('name', form.name);
        fd.append('gender', form.gender);
        fd.append('age_range', form.age_range);
        fd.append('vertical', form.vertical);
        await fetch('/api/admin/actors', { method: 'POST', body: fd });
      }
      setModalOpen(false);
      fetchActors();
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (actor: SystemActor) => {
    await fetch(`/api/admin/actors/${actor.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !actor.active }),
    });
    fetchActors();
  };

  const toggleFeatured = async (actor: SystemActor) => {
    await fetch(`/api/admin/actors/${actor.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ featured: !actor.featured }),
    });
    fetchActors();
  };

  const deleteActor = async (actor: SystemActor) => {
    if (!confirm(`Delete "${actor.name}"?`)) return;
    await fetch(`/api/admin/actors/${actor.id}`, { method: 'DELETE' });
    fetchActors();
  };

  if (authLoading || loading) {
    return <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--fg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading...</div>;
  }

  if (forbidden) {
    return <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--fg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Access denied</div>;
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--fg)', padding: '32px 40px' }}>
      <div style={{ maxWidth: 1000, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700, margin: 0 }}>Actor Registry</h1>
          <div style={{ display: 'flex', gap: 10 }}>
            {selectedIds.size > 0 ? (
              <button
                onClick={bulkDelete}
                style={{
                  padding: '10px 20px', borderRadius: 'var(--radius-md)', border: '1px solid var(--error-500)',
                  background: 'transparent', color: 'var(--error-500)',
                  fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, cursor: 'pointer',
                }}
              >
                Delete {selectedIds.size} selected
              </button>
            ) : null}
          <button
            onClick={openAdd}
            style={{
              padding: '10px 20px', borderRadius: 'var(--radius-md)', border: 'none',
              background: 'var(--accent)', color: 'var(--on-accent)',
              fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, cursor: 'pointer',
            }}
          >
            Add actor
          </button>
          </div>
        </div>

        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-default)', textAlign: 'left' }}>
                <th style={{ ...thStyle, width: 40 }}>
                  <input type="checkbox" checked={actors.length > 0 && selectedIds.size === actors.length} onChange={toggleSelectAll} style={{ cursor: 'pointer' }} />
                </th>
                <th style={{ ...thStyle, width: 40 }} />
                <th style={thStyle}>Image</th>
                <th style={thStyle}>Name</th>
                <th style={thStyle}>Gender</th>
                <th style={thStyle}>Age</th>
                <th style={thStyle}>Niche</th>
                <th style={thStyle}>Active</th>
                <th style={thStyle}>Featured</th>
                <th style={thStyle}>Actions</th>
              </tr>
            </thead>
            <SortableContext items={actors.map(a => a.id)} strategy={verticalListSortingStrategy}>
              <tbody>
                {actors.map(actor => (
                  <SortableRow
                    key={actor.id}
                    actor={actor}
                    selected={selectedIds.has(actor.id)}
                    onToggle={toggleSelect}
                    onEdit={openEdit}
                    onToggleActive={toggleActive}
                    onToggleFeatured={toggleFeatured}
                    onDelete={deleteActor}
                  />
                ))}
              </tbody>
            </SortableContext>
          </table>
        </DndContext>

        {actors.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--muted)', padding: 40 }}>No system actors yet</p>
        )}
      </div>

      {modalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(var(--neutral-950-rgb), 0.70)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200 }} onClick={() => setModalOpen(false)}>
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-lg)', padding: 32, width: 400, maxWidth: '90vw' }} onClick={e => e.stopPropagation()}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700, margin: '0 0 20px' }}>
              {editing ? 'Edit actor' : 'Add actor'}
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {!editing ? (
                <label style={labelStyle}>
                  Image
                  <input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => setFile(e.target.files?.[0] || null)} style={inputStyle} />
                </label>
              ) : null}
              <label style={labelStyle}>
                Name
                <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Mia" style={inputStyle} />
              </label>
              <label style={labelStyle}>
                Gender
                <select value={form.gender} onChange={e => setForm(f => ({ ...f, gender: e.target.value }))} style={inputStyle}>
                  {GENDER_OPTS.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </label>
              <label style={labelStyle}>
                Age range
                <select value={form.age_range} onChange={e => setForm(f => ({ ...f, age_range: e.target.value }))} style={inputStyle}>
                  {AGE_OPTS.map(a => <option key={a} value={a}>{a}</option>)}
                </select>
              </label>
              <label style={labelStyle}>
                Niche
                <select value={form.vertical} onChange={e => setForm(f => ({ ...f, vertical: e.target.value }))} style={inputStyle}>
                  {VERTICAL_OPTS.map(v => <option key={v} value={v}>{v}</option>)}
                </select>
              </label>
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 24 }}>
              <button onClick={() => setModalOpen(false)} style={{ ...iconBtnStyle, padding: '10px 20px' }}>Cancel</button>
              <button
                onClick={handleSave}
                disabled={saving || (!editing && !file) || !form.name}
                style={{
                  padding: '10px 20px', borderRadius: 'var(--radius-md)', border: 'none',
                  background: 'var(--accent)', color: 'var(--on-accent)',
                  fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600,
                  cursor: saving ? 'default' : 'pointer', opacity: saving ? 0.5 : 1,
                }}
              >
                {saving ? 'Saving...' : editing ? 'Save' : 'Add'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const thStyle: React.CSSProperties = { padding: '10px 12px', fontSize: 12, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.06em' };
const tdStyle: React.CSSProperties = { padding: '10px 12px', fontSize: 14 };
const iconBtnStyle: React.CSSProperties = { background: 'none', border: 'none', color: 'var(--fg)', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: 13, padding: '4px 8px', borderRadius: 'var(--radius-sm)' };
const labelStyle: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 500, color: 'var(--fg-2)' };
const inputStyle: React.CSSProperties = { padding: '10px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', background: 'var(--surface-low)', color: 'var(--fg)', fontFamily: 'var(--font-body)', fontSize: 14 };
