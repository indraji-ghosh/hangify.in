import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { HERO_SLIDES } from '../data/storeData.js';
import { HeroBurst } from './ComicMarks.jsx';

export default function HeroCarousel({ onAction }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(0);

  useEffect(() => {
    if (paused) return undefined;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5200);
    return () => clearInterval(timer);
  }, [paused]);

  const goTo = (next) => {
    const total = HERO_SLIDES.length;
    setIndex((next + total) % total);
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 45) {
      goTo(diff > 0 ? index + 1 : index - 1);
    }
  };

  return (
    <section
      className="hero-section"
      aria-label="Featured A4 poster frame collections"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className="hero-track"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {HERO_SLIDES.map((slide, i) => {
          const isDark = slide.theme === 'dark';
          return (
            <div
              className={`hero-slide ${isDark ? 'hero-slide-dark' : ''}`}
              key={slide.id}
              aria-hidden={i !== index}
            >
              <img
                src={slide.image}
                alt={slide.alt}
                className="hero-bg-img"
                loading={i === 0 ? 'eager' : 'lazy'}
              />
              <div className={`hero-scrim ${isDark ? 'hero-scrim-dark' : ''}`} />
              <div className="container hero-content">
                <div className="hero-copy-box">
                  <HeroBurst className={`hero-burst ${isDark ? 'burst-light' : ''}`} />
                  <div className="hero-headline">
                    <span className="hero-line-1 comic-outline-white">{slide.line1}</span>
                    <span className="hero-line-2 comic-outline-yellow">{slide.line2}</span>
                  </div>
                  <p className={`hero-sub ${isDark ? 'hero-sub-dark' : ''}`}>{slide.subtitle}</p>
                  <button
                    type="button"
                    className="btn-comic hero-cta"
                    onClick={() => onAction(slide.action)}
                  >
                    {slide.ctaLabel}
                    <ArrowRight size={15} strokeWidth={2.6} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        className="hero-arrow prev"
        onClick={() => goTo(index - 1)}
        aria-label="Previous banner"
      >
        <ChevronLeft size={20} strokeWidth={2.5} />
      </button>
      <button
        type="button"
        className="hero-arrow next"
        onClick={() => goTo(index + 1)}
        aria-label="Next banner"
      >
        <ChevronRight size={20} strokeWidth={2.5} />
      </button>

      <div className="hero-dots" role="tablist" aria-label="Banner slides">
        {HERO_SLIDES.map((slide, i) => (
          <button
            key={slide.id}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={`Slide ${i + 1}: ${slide.line1} ${slide.line2}`}
            className={`hero-dot ${i === index ? 'active' : ''}`}
            onClick={() => goTo(i)}
          />
        ))}
      </div>
    </section>
  );
}
