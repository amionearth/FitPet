import { createElement, useEffect, useRef, useState } from 'react';
import type { Species } from '../data/types';

type Props = { species: Species; animationName?: 'Idle'|'Walk'|'Run'|'Happy'|'Sad'|'Attack'|'Special'|'Hit'|'Victory'|'Defeat'; interactive?: boolean; className?: string };

export function PetViewer({ species, animationName = 'Idle', interactive = false, className = '' }: Props) {
  const [registered, setRegistered] = useState(false);
  const [failed, setFailed] = useState(false);
  const viewerRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    let live = true;
    void import('@google/model-viewer').then(() => { if (live) setRegistered(true); }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, []);
  useEffect(() => {
    const viewer = viewerRef.current as (HTMLElement & { autoplay?: boolean; cameraControls?: boolean; disablePan?: boolean }) | null;
    if (!viewer || !registered) return;
    viewer.autoplay = true;
    viewer.cameraControls = interactive;
    viewer.disablePan = !interactive;
  }, [interactive, registered]);

  if (failed) return <div className={`pet-model-fallback ${className}`} role="img" aria-label={`${species} companion model could not be displayed`}><span>3D model unavailable</span></div>;
  return <div className={`pet-model-shell ${className}`}>
    {!registered && <span className="pet-model-loading" role="status">Loading {species}…</span>}
    {createElement('model-viewer', {
      ref: viewerRef,
      src: `/models/pets/${species}.glb`,
      alt: `Low-poly ${species} FitPet companion`,
      loading: 'lazy',
      reveal: 'auto',
      'animation-name': animationName,
      'animation-crossfade-duration': '260',
      'touch-action': 'pan-y',
      'shadow-intensity': '0.6',
      'exposure': '1.05',
      'interaction-prompt': interactive ? 'auto' : 'none',
      onLoad: () => setFailed(false),
      onError: () => setFailed(true),
      'aria-label': `Animated 3D ${species} companion`,
    })}
  </div>;
}
