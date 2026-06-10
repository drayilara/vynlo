'use client';

import { Icon } from '@/app/(app)/studio/_components/ui/Icon';

interface HomeViewProps {
  displayName: string;
  hasAssets: boolean;
  loading: boolean;
  onCreateFirstAd: () => void;
  onCreateImageAd: () => void;
  onCreateVideoAd: () => void;
}

export function HomeView({ displayName, hasAssets, loading, onCreateFirstAd, onCreateImageAd, onCreateVideoAd }: HomeViewProps) {
  return (
    <main className="home fade-in">
      <div className="home__inner home__inner--activation">
        <header className="home__hero home__hero--centered">
          <h1 className="home__title home__title--activation">
            Hello, {displayName}.
          </h1>

          {!loading && (
            <>
              <div className="home__actions">
                {hasAssets ? (
                  <>
                    <button
                      className="home__cta home__cta--primary"
                      type="button"
                      onClick={onCreateVideoAd}
                    >
                      <Icon name="videocam" />
                      <span>Create video</span>
                    </button>
                    <button
                      className="home__cta"
                      type="button"
                      onClick={onCreateImageAd}
                    >
                      <Icon name="image" />
                      <span>Create image</span>
                    </button>
                  </>
                ) : (
                  <button
                    className="home__cta home__cta--primary home__cta--large"
                    type="button"
                    onClick={onCreateFirstAd}
                  >
                    <Icon name="auto_awesome" />
                    <span>Create your first Ad</span>
                  </button>
                )}
              </div>
              {!hasAssets && (
                <button
                  type="button"
                  className="home__skip-link"
                  onClick={onCreateImageAd}
                >
                  Skip for now — take me to the studio
                </button>
              )}
            </>
          )}
        </header>
      </div>
    </main>
  );
}
