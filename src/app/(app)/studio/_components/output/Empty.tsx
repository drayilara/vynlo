'use client';

const STEPS = [
  { title: 'Add a product photo', sub: 'Best on a plain white or black background.' },
  { title: 'Select an actor by clicking "Browse actors"', sub: 'Pick one of Vynlo actors or upload your own actor image.' },
  { title: 'Write a prompt', sub: 'Describe the scene, lighting, and mood you want.' },
  { title: 'Hit generate', sub: "That's it, your shoot will be ready in a few seconds." },
];

export function Empty() {
  return (
    <div className="empty fade-in">
      <span className="empty__badge">
        <span className="empty__dot" />
        No results yet
      </span>
      <h2 className="empty__title">How it works.</h2>
      <ol className="empty__steps">
        {STEPS.map((s, i) => (
          <li key={i} className="empty__step">
            <span className="empty__step-num">{i + 1}</span>
            <div>
              <div className="empty__step-title">{s.title}</div>
              <div className="empty__step-desc">{s.sub}</div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
