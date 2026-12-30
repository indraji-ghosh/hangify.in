import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { HERO_SLIDES } from '../data/storeData.js';
import { HeroBurst } from './ComicMarks.jsx';

export default function HeroCarousel({ slides, onAction }) {
  const activeSlides = Array.isArray(slides) && slides.length > 0 ? slides : HERO_SLIDES;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(0);

  useEffect(() => {
    if (index >= activeSlides.length) setIndex(0);
  }, [activeSlides.length, index]);

  useEffect(() => {
    if (paused || activeSlides.length <= 1) return undefined;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % activeSlides.length);
    }, 5200);
    return () => clearInterval(timer);
  }, [paused, activeSlides.length]);

  const goTo = (next) => {
    const total = activeSlides.length;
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
        {activeSlides.map((slide, i) => {
          const isDark = slide.theme === 'dark';
          return (
            <div
              className={`hero-slide ${isDark ? 'hero-slide-dark' : ''}`}
              key={slide.id || i}
              aria-hidden={i !== index}
            >
              <img
                src={slide.image}
                alt={slide.alt || `${slide.line1 || ''} ${slide.line2 || ''}`.trim() || 'Hangify banner'}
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
                    onClick={() => onAction(slide.action || 'scroll-catalog')}
                  >
                    {slide.ctaLabel || 'SHOP COLLECTION'}
                    <ArrowRight size={15} strokeWidth={2.6} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {activeSlides.length > 1 && (
        <>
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
            {activeSlides.map((slide, i) => (
              <button
                key={slide.id || i}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Slide ${i + 1}: ${slide.line1 || ''} ${slide.line2 || ''}`}
                className={`hero-dot ${i === index ? 'active' : ''}`}
                onClick={() => goTo(i)}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
