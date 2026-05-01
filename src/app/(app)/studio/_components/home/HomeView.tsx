'use client';

import { Icon } from '@/app/(app)/studio/_components/ui/Icon';

const HOME_TEMPLATES = [
  { id: 't1', name: 'UGC Testimonial',     kind: 'video', badge: 'Popular', desc: 'Selfie-style, 15s vertical. Plug in your script and product.' },
  { id: 't2', name: 'Product on White',    kind: 'image', badge: null,      desc: 'Clean studio shot. Drop your pack, get hero-ready angles.' },
  { id: 't3', name: 'Lifestyle Scene',     kind: 'image', badge: 'New',     desc: 'Contextual moments — cafe, gym, bathroom shelf.' },
  { id: 't4', name: 'Before / After',      kind: 'image', badge: null,      desc: 'Split-frame transformation for skincare & fitness.' },
  { id: 't5', name: 'Unboxing Reel',       kind: 'video', badge: null,      desc: 'Hands, tension, reveal. 9:16, 10s.' },
  { id: 't6', name: 'Ingredient Montage',  kind: 'video', badge: 'New',     desc: 'Macro shots of pour, splash, powder. Good for supplements.' },
];

const HOME_RECENT = [
  { id: 'r1', name: 'Nuro Supplements · Spring', count: 24, when: '2h ago' },
  { id: 'r2', name: 'Glow Co. Launch',           count: 12, when: 'Yesterday' },
  { id: 'r3', name: 'Ember Hoodie TikTok sprint',count: 8,  when: '3d ago' },
];

interface HomeViewProps {
  onMedia: (m: string) => void;
}

export function HomeView({ onMedia }: HomeViewProps) {
  const hour = new Date().getHours();
  const greeting = hour < 5 ? 'Up late' : hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening';

  return (
    <main className="home fade-in">
      <div className="home__inner">
        <header className="home__hero">
          <div className="home__eyebrow">Studio</div>
          <h1 className="home__title">
            {greeting}, Sol.<br />
            <span className="home__title-soft">What are we making?</span>
          </h1>
          <div className="home__cta-row">
            <button className="home__cta home__cta--primary" type="button" onClick={() => onMedia && onMedia('image')}>
              <Icon name="image" />
              <span>New image</span>
            </button>
            <button className="home__cta" type="button" onClick={() => onMedia && onMedia('video')}>
              <Icon name="movie" />
              <span>New video</span>
            </button>
            <button className="home__cta" type="button">
              <Icon name="cloud_upload" />
              <span>Upload</span>
            </button>
          </div>
        </header>

        <section className="home__section">
          <div className="home__section-head">
            <h2 className="home__section-title">Start from a template</h2>
            <a href="#" className="home__section-link">Browse all &rarr;</a>
          </div>
          <div className="home__templates">
            {HOME_TEMPLATES.map((t) => (
              <button key={t.id} className="home-template" type="button">
                <div className="home-template__thumb" data-kind={t.kind}>
                  <Icon name={t.kind === 'video' ? 'movie' : 'image'} />
                  {t.badge && <span className="home-template__badge">{t.badge}</span>}
                </div>
                <div className="home-template__meta">
                  <div className="home-template__top">
                    <span className="home-template__name">{t.name}</span>
                    <span className="home-template__kind">{t.kind}</span>
                  </div>
                  <span className="home-template__desc">{t.desc}</span>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="home__section">
          <div className="home__section-head">
            <h2 className="home__section-title">Jump back in</h2>
          </div>
          <div className="home__recent">
            {HOME_RECENT.map((r) => (
              <button key={r.id} className="home-recent" type="button">
                <div className="home-recent__icon"><Icon name="folder" /></div>
                <div className="home-recent__meta">
                  <span className="home-recent__name">{r.name}</span>
                  <span className="home-recent__sub">{r.count} assets &middot; {r.when}</span>
                </div>
                <Icon name="arrow_forward" />
              </button>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
