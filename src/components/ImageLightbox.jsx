import React, { useEffect } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

export default function ImageLightbox({ photo, photosList, onClose, onSelectPhoto }) {
  const currentIndex = photo && photosList ? photosList.findIndex((p) => p.id === photo.id) : -1;
  const isInList = currentIndex >= 0;

  const handlePrev = (e) => {
    e.stopPropagation();
    if (!isInList) return;
    if (currentIndex > 0) {
      onSelectPhoto(photosList[currentIndex - 1]);
    } else {
      onSelectPhoto(photosList[photosList.length - 1]);
    }
  };

  const handleNext = (e) => {
    e.stopPropagation();
    if (!isInList) return;
    if (currentIndex < photosList.length - 1) {
      onSelectPhoto(photosList[currentIndex + 1]);
    } else {
      onSelectPhoto(photosList[0]);
    }
  };

  useEffect(() => {
    if (!photo) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      if (!isInList) return;
      if (e.key === 'ArrowLeft') handlePrev(e);
      if (e.key === 'ArrowRight') handleNext(e);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [photo, currentIndex, photosList, isInList]);

  if (!photo) return null;

  return (
    <div className={`modal-overlay lightbox-overlay${photo.hideCaption ? ' lightbox-overlay--uncaptioned' : ''}`} onClick={onClose} role="dialog" aria-modal="true">
      <div className="lightbox-card" onClick={(e) => e.stopPropagation()}>
        <button 
          className="modal-close-btn lightbox-close-btn" 
          onClick={onClose} 
          aria-label="Fechar ampliação"
        >
          <X size={24} />
        </button>

        {/* Prev / Next buttons — só aparecem se a foto estiver na lista */}
        {isInList && photosList.length > 1 && (
          <>
            <button 
              onClick={handlePrev}
              style={{
                position: 'absolute',
                left: '-20px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'rgba(255,255,255,0.85)',
                border: 'none',
                borderRadius: '50%',
                width: '44px',
                height: '44px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                zIndex: 10
              }}
              aria-label="Foto anterior"
            >
              <ChevronLeft size={24} color="#0B192C" />
            </button>

            <button 
              onClick={handleNext}
              style={{
                position: 'absolute',
                right: '-20px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'rgba(255,255,255,0.85)',
                border: 'none',
                borderRadius: '50%',
                width: '44px',
                height: '44px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                zIndex: 10
              }}
              aria-label="Próxima foto"
            >
              <ChevronRight size={24} color="#0B192C" />
            </button>
          </>
        )}

        <img src={photo.image} alt={photo.title} className="lightbox-img" />

        {!photo.hideCaption && (
          <div className="lightbox-caption">
            <h4 style={{ fontSize: '1.25rem', fontFamily: 'var(--font-serif)', marginBottom: '4px' }}>{photo.title}</h4>
            <p style={{ fontSize: '0.9rem', color: '#E2E8F0' }}>{photo.subtitle || photo.description}</p>
          </div>
        )}
      </div>
    </div>
  );
}
