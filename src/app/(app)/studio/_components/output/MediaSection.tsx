'use client';

interface MediaSectionProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function MediaSection({ title, subtitle, children }: MediaSectionProps) {
  return (
    <section className="media-section">
      <header className="media-section__header">
        <h1 className="media-section__title">{title}</h1>
        {subtitle && <p className="media-section__subtitle">{subtitle}</p>}
      </header>
      <div className="media-section__body">
        {children}
      </div>
    </section>
  );
}
