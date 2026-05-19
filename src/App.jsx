import { useState, useEffect, useRef } from "react";

const FONT = `@import url('https://fonts.googleapis.com/css2?family=DM+Mono:ital,wght@0,300;0,400;0,500;1,300&family=Playfair+Display:wght@700;900&display=swap');`;

const DEFAULT_DATA = [
  {
    id: "music",
    name: "Music",
    color: "#c0a060",
    projects: [
      { id: "p1", name: "Band Songwriting", notes: "Original emo/rock material", status: "active" },
      { id: "p2", name: "Lead Guitar Practice", notes: "Technique, scales, phrasing", status: "active" },
      { id: "p3", name: "Tone & Pedalboard", notes: "Signal chain, EQ, boutique pedals", status: "active" },
      { id: "p4", name: "Drum Fundamentals", notes: "Grooves, fills, coordination", status: "backburner" },
    ],
  },
  {
    id: "dev",
    name: "Development",
    color: "#6090c0",
    projects: [
      { id: "p5", name: "Fretmark App", notes: "React guitar tab editor", status: "active" },
      { id: "p6", name: "MCP Server", notes: "Custom Gmail / ClickUp integrations", status: "active" },
      { id: "p7", name: "Investment Monitor", notes: "Python scripts, Discord alerts", status: "backburner" },
    ],
  },
  {
    id: "publishing",
    name: "KDP Publishing",
    color: "#80b080",
    projects: [
      { id: "p8", name: "Puzzle Books", notes: "Word search, sudoku, cryptograms", status: "active" },
      { id: "p9", name: "TTRPG Workbooks", notes: "Worldbuilding prompts, settlement builders", status: "active" },
      { id: "p10", name: "Pharmacy Niche", notes: "Insider knowledge, low competition", status: "backburner" },
    ],
  },
  {
    id: "creative",
    name: "Creative",
    color: "#b070b0",
    projects: [
      { id: "p11", name: "Card Game Design", notes: "Mechanics, playtesting, iteration", status: "active" },
      { id: "p12", name: "TTRPG Worldbuilding", notes: "Lore, maps, faction design", status: "active" },
    ],
  },
];

const uid = () => Math.random().toString(36).slice(2, 9);
const STORAGE_KEY = "project-draw-v2";

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return parsed.map(cat => ({
        ...cat,
        projects: cat.projects.map(p => ({ status: "active", ...p }))
      }));
    }
  } catch {}
  return DEFAULT_DATA;
}

function saveData(data) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch {}
}

export default function App() {
  const [categories, setCategories] = useState(() => loadData());
  const [selectedCats, setSelectedCats] = useState(() => loadData().map((c) => c.id));
  const [statusFilter, setStatusFilter] = useState("active");
  const [drawnProject, setDrawnProject] = useState(null);
  const [flipped, setFlipped] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [view, setView] = useState("draw");
  const [editingCat, setEditingCat] = useState(null);
  const [editingProj, setEditingProj] = useState(null);
  const [newCatName, setNewCatName] = useState("");
  const [newCatColor, setNewCatColor] = useState("#c0a060");
  const [newProjName, setNewProjName] = useState("");
  const [newProjNotes, setNewProjNotes] = useState("");
  const [newProjCat, setNewProjCat] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [manageStatusFilter, setManageStatusFilter] = useState("all");

  useEffect(() => saveData(categories), [categories]);

  const toggleCat = (id) =>
    setSelectedCats((prev) => prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]);
  const selectAll = () => setSelectedCats(categories.map((c) => c.id));
  const selectNone = () => setSelectedCats([]);

  const getPool = () =>
    categories
      .filter((c) => selectedCats.includes(c.id))
      .flatMap((c) =>
        c.projects
          .filter((p) => statusFilter === "all" || p.status === statusFilter)
          .map((p) => ({ ...p, catId: c.id, catName: c.name, catColor: c.color }))
      );

  const lastDrawnId = useRef(null);

  const draw = () => {
    const pool = getPool();
    if (!pool.length) return;
    const filtered = pool.filter(p => p.id !== lastDrawnId.current);
    const drawFrom = filtered.length > 0 ? filtered : pool;
    const pick = drawFrom[Math.floor(Math.random() * drawFrom.length)];
    lastDrawnId.current = pick.id;
    setFlipped(false);
    setDrawnProject(null);
    setIsDrawing(true);
    setTimeout(() => { setDrawnProject(pick); setFlipped(true); setIsDrawing(false); }, 320);
  };

  const addCategory = () => {
    if (!newCatName.trim()) return;
    const cat = { id: uid(), name: newCatName.trim(), color: newCatColor, projects: [] };
    setCategories((prev) => [...prev, cat]);
    setSelectedCats((prev) => [...prev, cat.id]);
    setNewCatName(""); setNewCatColor("#c0a060");
  };

  const updateCategory = (id, patch) =>
    setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));

  const deleteCategory = (id) => {
    setCategories((prev) => prev.filter((c) => c.id !== id));
    setSelectedCats((prev) => prev.filter((c) => c !== id));
    setConfirmDelete(null);
  };

  const addProject = () => {
    if (!newProjName.trim() || !newProjCat) return;
    const proj = { id: uid(), name: newProjName.trim(), notes: newProjNotes.trim(), status: "active" };
    setCategories((prev) =>
      prev.map((c) => (c.id === newProjCat ? { ...c, projects: [...c.projects, proj] } : c))
    );
    setNewProjName(""); setNewProjNotes("");
  };

  const updateProject = (catId, projId, patch) =>
    setCategories((prev) =>
      prev.map((c) =>
        c.id === catId
          ? { ...c, projects: c.projects.map((p) => (p.id === projId ? { ...p, ...patch } : p)) }
          : c
      )
    );

  const toggleProjectStatus = (catId, projId, current) =>
    updateProject(catId, projId, { status: current === "active" ? "backburner" : "active" });

  const deleteProject = (catId, projId) => {
    setCategories((prev) =>
      prev.map((c) =>
        c.id === catId ? { ...c, projects: c.projects.filter((p) => p.id !== projId) } : c
      )
    );
    setConfirmDelete(null);
  };

  const poolSize = getPool().length;

  const poolCountByCat = (catId) => {
    const cat = categories.find(c => c.id === catId);
    if (!cat) return 0;
    return cat.projects.filter(p => statusFilter === "all" || p.status === statusFilter).length;
  };

  return (
    <>
      <style>{`
        ${FONT}
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #111210; color: #e8e4dc; font-family: 'DM Mono', monospace; min-height: 100vh; }
        .app { display: flex; flex-direction: column; min-height: 100vh; max-width: 960px; margin: 0 auto; padding: 0 1rem; }

        .header { padding: 2rem 0 1.5rem; border-bottom: 1px solid #2a2a28; display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
        .header h1 { font-family: 'Playfair Display', serif; font-size: clamp(1.4rem, 4vw, 2rem); font-weight: 900; letter-spacing: -0.02em; color: #f0ebe0; }
        .header h1 span { color: #c0a060; }
        .tab-row { display: flex; gap: 0.25rem; }
        .tab { background: none; border: 1px solid #2a2a28; color: #888; font-family: 'DM Mono', monospace; font-size: 0.72rem; letter-spacing: 0.08em; text-transform: uppercase; padding: 0.4rem 0.9rem; cursor: pointer; transition: all 0.15s; }
        .tab:hover { border-color: #555; color: #ccc; }
        .tab.active { background: #c0a060; border-color: #c0a060; color: #111; }
        .main { flex: 1; padding: 1.5rem 0 3rem; }

        .status-bar { display: flex; gap: 0.25rem; margin-bottom: 1.5rem; flex-wrap: wrap; }
        .status-pill { background: none; border: 1px solid #2a2a28; color: #666; font-family: 'DM Mono', monospace; font-size: 0.65rem; letter-spacing: 0.1em; text-transform: uppercase; padding: 0.3rem 0.8rem; cursor: pointer; transition: all 0.15s; display: flex; align-items: center; gap: 0.4rem; }
        .status-pill:hover { border-color: #555; color: #bbb; }
        .status-pill.sel-active { border-color: #5a9a5a; color: #80c080; background: rgba(80,160,80,0.08); }
        .status-pill.sel-backburner { border-color: #6a6a9a; color: #9090c0; background: rgba(90,90,160,0.08); }
        .status-pill.sel-all { border-color: #555; color: #aaa; background: rgba(255,255,255,0.04); }
        .status-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }

        .draw-layout { display: grid; grid-template-columns: 220px 1fr; gap: 2rem; align-items: start; }
        @media (max-width: 600px) { .draw-layout { grid-template-columns: 1fr; } }

        .pool-panel { background: #181815; border: 1px solid #2a2a28; padding: 1rem; }
        .pool-label { font-size: 0.65rem; letter-spacing: 0.12em; text-transform: uppercase; color: #666; margin-bottom: 0.75rem; display: flex; justify-content: space-between; align-items: center; }
        .pool-label-actions { display: flex; gap: 0.5rem; }
        .pool-label button { background: none; border: none; color: #666; font-family: 'DM Mono', monospace; font-size: 0.65rem; cursor: pointer; text-decoration: underline; }
        .pool-label button:hover { color: #aaa; }
        .cat-toggle { display: flex; align-items: center; gap: 0.6rem; padding: 0.45rem 0; border-bottom: 1px solid #1e1e1c; cursor: pointer; user-select: none; font-size: 0.78rem; }
        .cat-toggle:last-child { border-bottom: none; }
        .cat-dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; transition: opacity 0.15s; }
        .cat-toggle.off .cat-dot { opacity: 0.2; }
        .cat-name { flex: 1; color: #bbb; transition: color 0.15s; }
        .cat-toggle.off .cat-name { color: #444; }
        .cat-count { font-size: 0.65rem; color: #555; }
        .pool-total { margin-top: 0.75rem; padding-top: 0.75rem; border-top: 1px solid #2a2a28; font-size: 0.68rem; color: #555; }
        .pool-total span { color: #c0a060; }

        .draw-center { display: flex; flex-direction: column; align-items: center; gap: 2rem; }
        .card-area { width: 100%; max-width: 400px; height: 220px; perspective: 1000px; cursor: pointer; }
        .card-inner { width: 100%; height: 100%; position: relative; transform-style: preserve-3d; transition: transform 0.5s cubic-bezier(0.4, 0, 0.2, 1); }
        .card-inner.flipped { transform: rotateY(180deg); }
        .card-face { position: absolute; inset: 0; backface-visibility: hidden; border: 1px solid #2a2a28; padding: 1.5rem; display: flex; flex-direction: column; justify-content: center; }
        .card-back { background: #181815; align-items: center; justify-content: center; }
        .card-back-pattern { font-size: 3rem; opacity: 0.06; user-select: none; font-family: 'Playfair Display', serif; font-weight: 900; letter-spacing: -0.05em; text-align: center; line-height: 1; }
        .card-front { background: #1a1a17; transform: rotateY(180deg); }
        .card-cat-label { font-size: 0.62rem; letter-spacing: 0.14em; text-transform: uppercase; margin-bottom: 0.5rem; display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
        .card-status-badge { font-size: 0.58rem; letter-spacing: 0.1em; padding: 0.1rem 0.4rem; border-radius: 2px; }
        .card-status-badge.active { background: rgba(80,160,80,0.15); color: #70b070; border: 1px solid rgba(80,160,80,0.25); }
        .card-status-badge.backburner { background: rgba(90,90,160,0.15); color: #8080b0; border: 1px solid rgba(90,90,160,0.25); }
        .card-proj-name { font-family: 'Playfair Display', serif; font-size: 1.6rem; font-weight: 700; color: #f0ebe0; line-height: 1.1; margin-bottom: 0.6rem; }
        .card-notes { font-size: 0.75rem; color: #777; font-style: italic; line-height: 1.4; }
        .card-empty { text-align: center; color: #444; font-size: 0.78rem; }

        .draw-btn { background: #c0a060; color: #111; border: none; font-family: 'DM Mono', monospace; font-size: 0.8rem; letter-spacing: 0.1em; text-transform: uppercase; padding: 0.85rem 2.5rem; cursor: pointer; font-weight: 500; transition: all 0.15s; }
        .draw-btn:hover { background: #d4b472; }
        .draw-btn:active { transform: scale(0.98); }
        .draw-btn:disabled { opacity: 0.4; cursor: default; }
        .draw-hint { font-size: 0.65rem; color: #444; letter-spacing: 0.06em; text-align: center; }

        .manage-layout { display: flex; flex-direction: column; gap: 2rem; }
        .section-head { font-size: 0.65rem; letter-spacing: 0.14em; text-transform: uppercase; color: #666; margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 1px solid #222; }

        .cat-list { display: flex; flex-direction: column; gap: 0.5rem; }
        .cat-row { background: #181815; border: 1px solid #252523; padding: 0.75rem 1rem; }
        .cat-row-head { display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap; }
        .cat-color-pill { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
        .cat-row-name { flex: 1; font-size: 0.85rem; color: #ddd; min-width: 80px; }
        .cat-row-badges { display: flex; gap: 0.3rem; align-items: center; }
        .cat-row-badge { font-size: 0.62rem; color: #555; background: #1e1e1c; padding: 0.2rem 0.5rem; border-radius: 2px; }
        .badge-active { color: #5a9a5a; background: rgba(80,160,80,0.08); }
        .badge-bb { color: #6a6a9a; background: rgba(90,90,160,0.08); }
        .row-actions { display: flex; gap: 0.4rem; }
        .act-btn { background: none; border: 1px solid #2a2a28; color: #666; font-family: 'DM Mono', monospace; font-size: 0.62rem; padding: 0.25rem 0.6rem; cursor: pointer; transition: all 0.15s; text-transform: uppercase; letter-spacing: 0.06em; white-space: nowrap; }
        .act-btn:hover { border-color: #555; color: #bbb; }
        .act-btn.danger:hover { border-color: #8b3333; color: #c05050; }
        .act-btn.to-bb { border-color: #3a6a3a; color: #5a9a5a; }
        .act-btn.to-bb:hover { background: rgba(80,160,80,0.1); }
        .act-btn.to-active { border-color: #4a4a7a; color: #7070a0; }
        .act-btn.to-active:hover { background: rgba(90,90,160,0.1); }

        .inline-edit { display: flex; gap: 0.5rem; align-items: flex-end; flex-wrap: wrap; padding-top: 0.75rem; margin-top: 0.75rem; border-top: 1px solid #222; }
        .field { background: #111210; border: 1px solid #2a2a28; color: #ddd; font-family: 'DM Mono', monospace; font-size: 0.78rem; padding: 0.4rem 0.6rem; outline: none; width: 100%; }
        .field:focus { border-color: #c0a060; }
        .save-btn { background: #c0a060; border: none; color: #111; font-family: 'DM Mono', monospace; font-size: 0.72rem; padding: 0.4rem 1rem; cursor: pointer; font-weight: 500; white-space: nowrap; text-transform: uppercase; letter-spacing: 0.08em; }
        .save-btn:hover { background: #d4b472; }
        .cancel-btn { background: none; border: 1px solid #2a2a28; color: #666; font-family: 'DM Mono', monospace; font-size: 0.72rem; padding: 0.4rem 0.8rem; cursor: pointer; text-transform: uppercase; letter-spacing: 0.08em; }
        .cancel-btn:hover { border-color: #555; color: #aaa; }

        .proj-list { margin-top: 0.75rem; border-top: 1px solid #1e1e1c; }
        .proj-row { display: flex; align-items: center; gap: 0.6rem; padding: 0.5rem 0; border-bottom: 1px solid #1a1a18; }
        .proj-row:last-child { border-bottom: none; }
        .proj-row.dimmed { opacity: 0.55; }
        .proj-status-pip { width: 5px; height: 5px; border-radius: 50%; flex-shrink: 0; }
        .proj-info { flex: 1; min-width: 0; }
        .proj-name { font-size: 0.78rem; color: #bbb; }
        .proj-notes-text { font-size: 0.68rem; color: #555; font-style: italic; margin-top: 0.1rem; }

        .add-form { background: #181815; border: 1px solid #252523; padding: 1rem; }
        .add-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
        @media (max-width: 500px) { .add-form-grid { grid-template-columns: 1fr; } }
        .add-form label { font-size: 0.62rem; color: #555; letter-spacing: 0.08em; text-transform: uppercase; display: block; margin-bottom: 0.25rem; }
        select.field { appearance: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='%23666'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 0.6rem center; padding-right: 1.5rem; }
        select.field option { background: #181815; }

        .confirm-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.7); display: flex; align-items: center; justify-content: center; z-index: 100; }
        .confirm-box { background: #181815; border: 1px solid #2a2a28; padding: 1.5rem 2rem; max-width: 340px; width: 90%; }
        .confirm-box p { font-size: 0.82rem; color: #bbb; margin-bottom: 1.25rem; line-height: 1.5; }
        .confirm-box strong { color: #f0ebe0; }
        .confirm-actions { display: flex; gap: 0.5rem; justify-content: flex-end; }

        .color-row { display: flex; align-items: center; gap: 0.5rem; }
        input[type="color"] { width: 36px; height: 28px; border: 1px solid #2a2a28; background: none; cursor: pointer; padding: 2px; }
      `}</style>

      <div className="app">
        <header className="header">
          <h1>Project <span>Draw</span></h1>
          <div className="tab-row">
            <button className={`tab ${view === "draw" ? "active" : ""}`} onClick={() => setView("draw")}>Draw</button>
            <button className={`tab ${view === "manage" ? "active" : ""}`} onClick={() => setView("manage")}>Manage</button>
          </div>
        </header>

        <main className="main">
          {view === "draw" ? (
            <DrawView
              categories={categories}
              selectedCats={selectedCats}
              toggleCat={toggleCat}
              selectAll={selectAll}
              selectNone={selectNone}
              drawnProject={drawnProject}
              flipped={flipped}
              isDrawing={isDrawing}
              draw={draw}
              poolSize={poolSize}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              poolCountByCat={poolCountByCat}
            />
          ) : (
            <ManageView
              categories={categories}
              editingCat={editingCat} setEditingCat={setEditingCat}
              editingProj={editingProj} setEditingProj={setEditingProj}
              updateCategory={updateCategory}
              deleteCategory={deleteCategory}
              addCategory={addCategory}
              newCatName={newCatName} setNewCatName={setNewCatName}
              newCatColor={newCatColor} setNewCatColor={setNewCatColor}
              addProject={addProject}
              updateProject={updateProject}
              toggleProjectStatus={toggleProjectStatus}
              deleteProject={deleteProject}
              newProjName={newProjName} setNewProjName={setNewProjName}
              newProjNotes={newProjNotes} setNewProjNotes={setNewProjNotes}
              newProjCat={newProjCat} setNewProjCat={setNewProjCat}
              confirmDelete={confirmDelete} setConfirmDelete={setConfirmDelete}
              manageStatusFilter={manageStatusFilter} setManageStatusFilter={setManageStatusFilter}
            />
          )}
        </main>
      </div>
    </>
  );
}

function StatusBar({ value, onChange, counts }) {
  return (
    <div className="status-bar">
      <button className={`status-pill ${value === "active" ? "sel-active" : ""}`} onClick={() => onChange("active")}>
        <span className="status-dot" style={{ background: "#5a9a5a" }} />
        Active <span style={{ opacity: 0.55 }}>· {counts.active}</span>
      </button>
      <button className={`status-pill ${value === "backburner" ? "sel-backburner" : ""}`} onClick={() => onChange("backburner")}>
        <span className="status-dot" style={{ background: "#6a6a9a" }} />
        Backburner <span style={{ opacity: 0.55 }}>· {counts.backburner}</span>
      </button>
      <button className={`status-pill ${value === "all" ? "sel-all" : ""}`} onClick={() => onChange("all")}>
        All <span style={{ opacity: 0.55 }}>· {counts.all}</span>
      </button>
    </div>
  );
}

function DrawView({ categories, selectedCats, toggleCat, selectAll, selectNone, drawnProject, flipped, isDrawing, draw, poolSize, statusFilter, setStatusFilter, poolCountByCat }) {
  const allProjects = categories.flatMap(c => c.projects);
  const counts = {
    active: allProjects.filter(p => p.status === "active").length,
    backburner: allProjects.filter(p => p.status === "backburner").length,
    all: allProjects.length,
  };

  return (
    <div>
      <StatusBar value={statusFilter} onChange={setStatusFilter} counts={counts} />
      <div className="draw-layout">
        <aside className="pool-panel">
          <div className="pool-label">
            Pool
            <span className="pool-label-actions">
              <button onClick={selectAll}>All</button>
              <button onClick={selectNone}>None</button>
            </span>
          </div>
          {categories.map((cat) => {
            const on = selectedCats.includes(cat.id);
            const count = poolCountByCat(cat.id);
            return (
              <div key={cat.id} className={`cat-toggle ${on ? "" : "off"}`} onClick={() => toggleCat(cat.id)}>
                <div className="cat-dot" style={{ background: cat.color }} />
                <span className="cat-name">{cat.name}</span>
                <span className="cat-count">{count}</span>
              </div>
            );
          })}
          <div className="pool-total"><span>{poolSize}</span> in pool</div>
        </aside>

        <div className="draw-center">
          <div className="card-area" onClick={!isDrawing && poolSize > 0 ? draw : undefined}>
            <div className={`card-inner ${flipped ? "flipped" : ""}`}>
              <div className="card-face card-back">
                {drawnProject === null && !isDrawing
                  ? <div className="card-empty">Draw a project from the pool</div>
                  : <div className="card-back-pattern">DRAW</div>
                }
              </div>
              <div className="card-face card-front">
                {drawnProject && (
                  <>
                    <div className="card-cat-label" style={{ color: drawnProject.catColor }}>
                      {drawnProject.catName}
                      <span className={`card-status-badge ${drawnProject.status}`}>
                        {drawnProject.status}
                      </span>
                    </div>
                    <div className="card-proj-name">{drawnProject.name}</div>
                    {drawnProject.notes && <div className="card-notes">{drawnProject.notes}</div>}
                  </>
                )}
              </div>
            </div>
          </div>

          <button className="draw-btn" onClick={draw} disabled={isDrawing || poolSize === 0}>
            {isDrawing ? "Drawing…" : "Draw Project"}
          </button>
          <div className="draw-hint">
            {poolSize === 0
              ? "No projects match current filters"
              : `${poolSize} project${poolSize !== 1 ? "s" : ""} eligible · click card or button`}
          </div>
        </div>
      </div>
    </div>
  );
}

function ManageView({
  categories, editingCat, setEditingCat, editingProj, setEditingProj,
  updateCategory, deleteCategory, addCategory,
  newCatName, setNewCatName, newCatColor, setNewCatColor,
  addProject, updateProject, toggleProjectStatus, deleteProject,
  newProjName, setNewProjName, newProjNotes, setNewProjNotes,
  newProjCat, setNewProjCat,
  confirmDelete, setConfirmDelete,
  manageStatusFilter, setManageStatusFilter,
}) {
  const [editCatDraft, setEditCatDraft] = useState({});
  const [editProjDraft, setEditProjDraft] = useState({});

  const startEditCat = (cat) => { setEditingCat(cat.id); setEditCatDraft({ name: cat.name, color: cat.color }); };
  const saveEditCat = (id) => {
    if (editCatDraft.name?.trim()) updateCategory(id, { name: editCatDraft.name.trim(), color: editCatDraft.color });
    setEditingCat(null);
  };
  const startEditProj = (catId, proj) => {
    setEditingProj(`${catId}::${proj.id}`);
    setEditProjDraft({ name: proj.name, notes: proj.notes || "" });
  };
  const saveEditProj = (catId, projId) => {
    if (editProjDraft.name?.trim()) updateProject(catId, projId, { name: editProjDraft.name.trim(), notes: editProjDraft.notes });
    setEditingProj(null);
  };

  const allProjects = categories.flatMap(c => c.projects);
  const counts = {
    active: allProjects.filter(p => p.status === "active").length,
    backburner: allProjects.filter(p => p.status === "backburner").length,
    all: allProjects.length,
  };

  const fLabel = (s) => ({ active: "Active", backburner: "Backburner", all: "All" }[s]);

  return (
    <div className="manage-layout">
      {confirmDelete && (
        <div className="confirm-overlay" onClick={() => setConfirmDelete(null)}>
          <div className="confirm-box" onClick={(e) => e.stopPropagation()}>
            <p>Delete <strong>{confirmDelete.name}</strong>?{confirmDelete.type === "cat" ? " This will also delete all projects within it." : ""} This can't be undone.</p>
            <div className="confirm-actions">
              <button className="cancel-btn" onClick={() => setConfirmDelete(null)}>Cancel</button>
              <button className="save-btn" style={{ background: "#8b3333", color: "#fff" }}
                onClick={() => confirmDelete.type === "cat"
                  ? deleteCategory(confirmDelete.id)
                  : deleteProject(confirmDelete.catId, confirmDelete.id)
                }>Delete</button>
            </div>
          </div>
        </div>
      )}

      <section>
        <div className="section-head">Projects</div>
        <StatusBar value={manageStatusFilter} onChange={setManageStatusFilter} counts={counts} />
        <div className="cat-list">
          {categories.map((cat) => {
            const visibleProjects = cat.projects.filter(p =>
              manageStatusFilter === "all" || p.status === manageStatusFilter
            );
            const activeCount = cat.projects.filter(p => p.status === "active").length;
            const bbCount = cat.projects.filter(p => p.status === "backburner").length;

            return (
              <div key={cat.id} className="cat-row">
                <div className="cat-row-head">
                  <div className="cat-color-pill" style={{ background: cat.color }} />
                  <span className="cat-row-name">{cat.name}</span>
                  <div className="cat-row-badges">
                    {activeCount > 0 && <span className={`cat-row-badge badge-active`}>{activeCount} active</span>}
                    {bbCount > 0 && <span className={`cat-row-badge badge-bb`}>{bbCount} bb</span>}
                  </div>
                  <div className="row-actions">
                    <button className="act-btn" onClick={() => editingCat === cat.id ? setEditingCat(null) : startEditCat(cat)}>
                      {editingCat === cat.id ? "Close" : "Edit"}
                    </button>
                    <button className="act-btn danger" onClick={() => setConfirmDelete({ type: "cat", id: cat.id, name: cat.name })}>Del</button>
                  </div>
                </div>

                {editingCat === cat.id && (
                  <div className="inline-edit">
                    <div style={{ flex: 1, minWidth: 140 }}>
                      <label style={{ fontSize: "0.62rem", color: "#555", textTransform: "uppercase", letterSpacing: "0.08em", display: "block", marginBottom: "0.25rem" }}>Name</label>
                      <input className="field" value={editCatDraft.name} onChange={(e) => setEditCatDraft(d => ({ ...d, name: e.target.value }))} />
                    </div>
                    <div>
                      <label style={{ fontSize: "0.62rem", color: "#555", textTransform: "uppercase", letterSpacing: "0.08em", display: "block", marginBottom: "0.25rem" }}>Color</label>
                      <div className="color-row">
                        <input type="color" value={editCatDraft.color} onChange={(e) => setEditCatDraft(d => ({ ...d, color: e.target.value }))} />
                        <span style={{ fontSize: "0.72rem", color: "#666" }}>{editCatDraft.color}</span>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "0.4rem" }}>
                      <button className="save-btn" onClick={() => saveEditCat(cat.id)}>Save</button>
                      <button className="cancel-btn" onClick={() => setEditingCat(null)}>Cancel</button>
                    </div>
                  </div>
                )}

                {visibleProjects.length > 0 ? (
                  <div className="proj-list">
                    {visibleProjects.map((proj) => {
                      const editKey = `${cat.id}::${proj.id}`;
                      const isActive = proj.status === "active";
                      return (
                        <div key={proj.id}>
                          <div className={`proj-row ${!isActive ? "dimmed" : ""}`}>
                            <div className="proj-status-pip" style={{ background: isActive ? "#5a9a5a" : "#6a6a9a" }} />
                            <div className="proj-info">
                              <div className="proj-name">{proj.name}</div>
                              {proj.notes && <div className="proj-notes-text">{proj.notes}</div>}
                            </div>
                            <div className="row-actions">
                              <button
                                className={`act-btn ${isActive ? "to-bb" : "to-active"}`}
                                onClick={() => toggleProjectStatus(cat.id, proj.id, proj.status)}
                                title={isActive ? "Move to backburner" : "Restore to active"}
                              >
                                {isActive ? "→ BB" : "→ Active"}
                              </button>
                              <button className="act-btn" onClick={() => editingProj === editKey ? setEditingProj(null) : startEditProj(cat.id, proj)}>
                                {editingProj === editKey ? "Close" : "Edit"}
                              </button>
                              <button className="act-btn danger" onClick={() => setConfirmDelete({ type: "proj", id: proj.id, catId: cat.id, name: proj.name })}>Del</button>
                            </div>
                          </div>
                          {editingProj === editKey && (
                            <div className="inline-edit">
                              <div style={{ flex: 1, minWidth: 140 }}>
                                <label style={{ fontSize: "0.62rem", color: "#555", textTransform: "uppercase", letterSpacing: "0.08em", display: "block", marginBottom: "0.25rem" }}>Name</label>
                                <input className="field" value={editProjDraft.name} onChange={(e) => setEditProjDraft(d => ({ ...d, name: e.target.value }))} />
                              </div>
                              <div style={{ flex: 2, minWidth: 180 }}>
                                <label style={{ fontSize: "0.62rem", color: "#555", textTransform: "uppercase", letterSpacing: "0.08em", display: "block", marginBottom: "0.25rem" }}>Notes</label>
                                <input className="field" value={editProjDraft.notes} onChange={(e) => setEditProjDraft(d => ({ ...d, notes: e.target.value }))} />
                              </div>
                              <div style={{ display: "flex", gap: "0.4rem" }}>
                                <button className="save-btn" onClick={() => saveEditProj(cat.id, proj.id)}>Save</button>
                                <button className="cancel-btn" onClick={() => setEditingProj(null)}>Cancel</button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  cat.projects.length > 0 && manageStatusFilter !== "all" && (
                    <div style={{ fontSize: "0.68rem", color: "#3a3a38", padding: "0.5rem 0", fontStyle: "italic" }}>
                      No {fLabel(manageStatusFilter).toLowerCase()} projects here
                    </div>
                  )
                )}
              </div>
            );
          })}

          <div className="add-form" style={{ marginTop: "0.5rem" }}>
            <div className="section-head" style={{ marginBottom: "0.75rem" }}>Add Category</div>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "flex-end" }}>
              <div style={{ flex: 1, minWidth: 160 }}>
                <label style={{ fontSize: "0.62rem", color: "#555", textTransform: "uppercase", letterSpacing: "0.08em", display: "block", marginBottom: "0.25rem" }}>Name</label>
                <input className="field" placeholder="Category name" value={newCatName} onChange={(e) => setNewCatName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addCategory()} />
              </div>
              <div>
                <label style={{ fontSize: "0.62rem", color: "#555", textTransform: "uppercase", letterSpacing: "0.08em", display: "block", marginBottom: "0.25rem" }}>Color</label>
                <div className="color-row">
                  <input type="color" value={newCatColor} onChange={(e) => setNewCatColor(e.target.value)} />
                </div>
              </div>
              <button className="save-btn" onClick={addCategory}>Add</button>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="section-head">Add Project</div>
        <div className="add-form">
          <div className="add-form-grid">
            <div>
              <label>Category</label>
              <select className="field" value={newProjCat} onChange={(e) => setNewProjCat(e.target.value)}>
                <option value="">— select —</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label>Project Name</label>
              <input className="field" placeholder="e.g. Lead guitar practice" value={newProjName} onChange={(e) => setNewProjName(e.target.value)} />
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <label>Notes (optional)</label>
              <input className="field" placeholder="Short description or focus area" value={newProjNotes} onChange={(e) => setNewProjNotes(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addProject()} />
            </div>
          </div>
          <div style={{ marginTop: "0.75rem", display: "flex", gap: "0.75rem", alignItems: "center" }}>
            <button className="save-btn" onClick={addProject}>Add Project</button>
            <span style={{ fontSize: "0.65rem", color: "#444" }}>New projects start as Active</span>
          </div>
        </div>
      </section>
    </div>
  );
}
