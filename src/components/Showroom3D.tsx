import { useContext, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Box, Check, ChevronLeft, ChevronRight, Hand, Maximize2, MousePointer2, RotateCcw } from 'lucide-react';
import { carModels, partContent, partOptions, type PartId } from '../showroom/cars';
import { EnquireButton, Eyebrow, FormContext } from './ui';
import { cn } from '../utils/cn';

type Frame = { x: number; y: number; scale: number; rx: number; ry: number };

const frames: Record<PartId, Frame> = {
  body: { x: 0, y: 2, scale: 1.08, rx: 5, ry: -10 },
  bonnet: { x: 10, y: 6, scale: 1.85, rx: 8, ry: -16 },
  cabin: { x: -6, y: 8, scale: 1.72, rx: 2, ry: -6 },
  headlights: { x: 22, y: 2, scale: 2.15, rx: 4, ry: -18 },
  'front-wheels': { x: 8, y: -12, scale: 2.25, rx: 10, ry: -12 },
  'rear-wheels': { x: -24, y: -8, scale: 2.2, rx: 8, ry: 8 },
  boot: { x: -20, y: 4, scale: 1.9, rx: 4, ry: 14 },
  'taxi-sign': { x: -2, y: 18, scale: 1.95, rx: -6, ry: -4 },
};

const hotspots: Record<string, Partial<Record<PartId, { x: number; y: number }>>> = {
  executive: {
    bonnet: { x: 46, y: 46 },
    cabin: { x: 62, y: 38 },
    headlights: { x: 31, y: 50 },
    'front-wheels': { x: 50, y: 66 },
    'rear-wheels': { x: 76, y: 58 },
    boot: { x: 80, y: 44 },
  },
  suv: {
    bonnet: { x: 42, y: 48 },
    cabin: { x: 58, y: 36 },
    headlights: { x: 32, y: 50 },
    'front-wheels': { x: 42, y: 68 },
    'rear-wheels': { x: 70, y: 60 },
    boot: { x: 76, y: 44 },
  },
  taxi: {
    bonnet: { x: 40, y: 50 },
    cabin: { x: 60, y: 42 },
    headlights: { x: 30, y: 52 },
    'front-wheels': { x: 44, y: 68 },
    'rear-wheels': { x: 74, y: 62 },
    boot: { x: 80, y: 48 },
    'taxi-sign': { x: 58, y: 24 },
  },
};

function detailImage(modelId: string, partId: PartId, fallback: string) {
  if (partId === 'cabin') return '/images/interior.webp';
  if (partId === 'boot' && modelId === 'executive') return '/images/rear.webp';
  return fallback;
}

export function ShowroomSection() {
  const [modelId, setModelId] = useState(carModels[0].id);
  const [partId, setPartId] = useState<PartId>('body');
  const [fullscreen, setFullscreen] = useState(false);
  const [orbit, setOrbit] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const form = useContext(FormContext);
  const model = carModels.find((item) => item.id === modelId) ?? carModels[0];
  const part = partContent[partId];
  const modelIndex = carModels.findIndex((item) => item.id === modelId);
  const frame = frames[partId];
  const photo = detailImage(modelId, partId, model.image);
  const points = hotspots[modelId] ?? hotspots.executive;

  const changeModel = (id: string) => {
    setModelId(id);
    setPartId('body');
    setOrbit({ x: 0, y: 0 });
    setZoom(1);
  };

  const stepModel = (direction: number) => {
    changeModel(carModels[(modelIndex + direction + carModels.length) % carModels.length].id);
  };

  const selectPart = (id: PartId) => {
    setPartId(id);
    setOrbit({ x: 0, y: 0 });
  };

  const reset = () => {
    setPartId('body');
    setOrbit({ x: 0, y: 0 });
    setZoom(1);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button')) return;
    drag.current = { x: event.clientX, y: event.clientY, ox: orbit.x, oy: orbit.y };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    setOrbit({
      x: Math.max(-28, Math.min(28, drag.current.oy + dy * 0.08)),
      y: Math.max(-42, Math.min(42, drag.current.ox + dx * 0.12)),
    });
  };

  const toggleFullscreen = async () => {
    if (!stageRef.current) return;
    if (document.fullscreenElement) await document.exitFullscreen();
    else await stageRef.current.requestFullscreen?.();
  };

  useEffect(() => {
    const onFullscreen = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFullscreen);
    return () => document.removeEventListener('fullscreenchange', onFullscreen);
  }, []);

  return (
    <section className="showroom-section section-pad" id="3d-showroom" aria-labelledby="showroom-title">
      <div className="wrap">
        <div className="showroom-heading">
          <div>
            <Eyebrow>Interactive 3D showroom</Eyebrow>
            <h2 className="section-title" id="showroom-title">
              Explore every angle. <span>Select any part.</span>
            </h2>
          </div>
          <p>
            Explore the campaign vehicles. Drag to move the view, zoom in, or select the bonnet, cabin,
            lights, wheels or boot to inspect that detail.
          </p>
        </div>

        <div className="showroom-shell">
          <div
            className={cn('viewer-stage photo-stage', fullscreen && 'is-fullscreen')}
            ref={stageRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={() => {
              drag.current = null;
            }}
            onPointerCancel={() => {
              drag.current = null;
            }}
            onWheel={(event) => {
              event.preventDefault();
              setZoom((value) => Math.max(1, Math.min(2.4, value + (event.deltaY < 0 ? 0.12 : -0.12))));
            }}
          >
            <div className="photo-rig" style={{ transform: `scale(${zoom})` }}>
              <div
                className="photo-plane"
                style={{
                  transform: `rotateX(${frame.rx + orbit.x}deg) rotateY(${frame.ry + orbit.y}deg) translate3d(${frame.x}%, ${frame.y}%, 0) scale(${frame.scale})`,
                }}
              >
                <img key={photo} src={photo} alt={`${model.name} ${part.label} view`} draggable={false} />
                {partId === 'body' &&
                  partOptions(modelId)
                    .filter((id) => id !== 'body' && points[id])
                    .map((id) => (
                      <button
                        key={id}
                        type="button"
                        className="car-hotspot"
                        style={{ left: `${points[id]!.x}%`, top: `${points[id]!.y}%` }}
                        aria-label={`Inspect ${partContent[id].label}`}
                        onClick={() => selectPart(id)}
                      >
                        <span>{partContent[id].label}</span>
                      </button>
                    ))}
              </div>
            </div>

            <div className="viewer-top">
              <div className="model-badge">
                <Box size={16} aria-hidden="true" />
                <span>{model.name}</span>
                <i />
                <small>{partId === 'cabin' ? 'INSIDE VIEW' : partId === 'boot' ? 'REAR VIEW' : 'SHARP 3D'}</small>
              </div>
              <div className="viewer-tools">
                <button type="button" className="viewer-tool" aria-label="Reset view" onClick={reset}>
                  <RotateCcw size={18} />
                </button>
                <button
                  type="button"
                  className="viewer-tool"
                  aria-label={fullscreen ? 'Exit full screen' : 'Open full screen'}
                  onClick={() => void toggleFullscreen()}
                >
                  <Maximize2 size={18} />
                </button>
              </div>
            </div>

            <button type="button" className="model-arrow model-arrow-prev" aria-label="Previous car model" onClick={() => stepModel(-1)}>
              <ChevronLeft size={24} />
            </button>
            <button type="button" className="model-arrow model-arrow-next" aria-label="Next car model" onClick={() => stepModel(1)}>
              <ChevronRight size={24} />
            </button>

            <div className="viewer-hint">
              <Hand size={15} aria-hidden="true" /> Drag to move
              <MousePointer2 size={15} aria-hidden="true" /> Click a part to zoom
            </div>

            <div className="part-dock" role="group" aria-label="Select a vehicle part">
              {partOptions(modelId).map((id) => (
                <button
                  key={id}
                  type="button"
                  className={cn('part-chip', partId === id && 'active')}
                  aria-pressed={partId === id}
                  onClick={() => selectPart(id)}
                >
                  {partContent[id].label}
                </button>
              ))}
            </div>
          </div>

          <aside className="spec-panel" aria-live="polite">
            <div className="spec-model-image">
              <img src={photo} alt="" />
              <span>{partId === 'body' ? model.tag : part.label}</span>
            </div>
            <p className="spec-kicker">Selected: {part.label}</p>
            <h3>{part.title}</h3>
            <p className="spec-description">{part.description}</p>
            {partId === 'body' ? (
              <dl className="car-specs">
                {model.specs.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <ul className="part-details">
                {part.details.map((detail) => (
                  <li key={detail}>
                    <Check size={16} strokeWidth={2.6} aria-hidden="true" />
                    {detail}
                  </li>
                ))}
              </ul>
            )}
            <div className="spec-note">
              The showroom uses campaign photography, not a live fleet listing. Exact vehicle availability
              depends on your circumstances.
            </div>
            <EnquireButton type={model.enquiryType} className="w-full">
              Ask about the {model.name}
            </EnquireButton>
            <button type="button" className="spec-callback" onClick={() => form('callback')}>
              Or request a call from the team
            </button>
          </aside>
        </div>

        <div className="model-rail" role="group" aria-label="Choose a car">
          {carModels.map((item, index) => (
            <button
              type="button"
              key={item.id}
              className={cn('model-card', modelId === item.id && 'active')}
              aria-pressed={modelId === item.id}
              onClick={() => changeModel(item.id)}
            >
              <img src={item.image} alt="" />
              <span className="model-card-copy">
                <small>
                  0{index + 1} / 0{carModels.length}
                </small>
                <strong>{item.name}</strong>
                <span>{item.tag}</span>
              </span>
              <span className="model-card-action">
                {modelId === item.id ? <Check size={18} /> : <ChevronRight size={18} />}
              </span>
            </button>
          ))}
        </div>

        <div className="showroom-bottom-note">
          <span>
            <Check size={16} /> Same website vehicles, full colour
          </span>
          <span>
            <Check size={16} /> Drag, zoom and part inspection
          </span>
          <span>
            <Check size={16} /> Inside and rear views
          </span>
        </div>
      </div>
    </section>
  );
}
