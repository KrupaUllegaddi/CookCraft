import React, { useEffect, useMemo, useState } from 'react';

const VARIANT_CLASSES = {
  card: 'w-full h-32 object-cover rounded-xl border-[1.5px] border-[#2D241E] dark:border-[#463B32]',
  detail: 'w-full sm:w-52 h-40 object-cover rounded-xl border-[1.5px] border-[#2D241E] dark:border-[#463B32]',
  thumb: 'w-20 h-14 shrink-0 object-cover rounded-xl border-[1.5px] border-[#2D241E] dark:border-[#463B32]',
};

const FALLBACK_PALETTES = [
  { main: '#E49B38', shade: '#B8691E', accent: '#6BAF5D', garnish: '#E4574F' },
  { main: '#F2C14E', shade: '#C98A1B', accent: '#437A39', garnish: '#F9FAFB' },
  { main: '#D96B43', shade: '#A34124', accent: '#F5C443', garnish: '#6BAF5D' },
  { main: '#E6D3B3', shade: '#C2A882', accent: '#6BAF5D', garnish: '#D96B43' },
];

function hashSlug(input = '') {
  let h = 0;
  for (let i = 0; i < input.length; i += 1) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h;
}

function PixelFallbackPortrait({ dish, className }) {
  const palette = useMemo(() => {
    const key = dish?.slug || dish?.id || dish?.title || 'dish';
    return FALLBACK_PALETTES[hashSlug(key) % FALLBACK_PALETTES.length];
  }, [dish?.id, dish?.slug, dish?.title]);

  return (
    <svg
      viewBox="0 0 32 24"
      preserveAspectRatio="xMidYMid slice"
      shapeRendering="crispEdges"
      role="img"
      aria-label={dish?.title || 'Dish illustration'}
      className={`${className} block bg-[#8F552F]`}
    >
      {/* Warm wooden tabletop */}
      <rect x="0" y="0" width="32" height="24" fill="#9A5D36" />
      <rect x="0" y="5" width="32" height="1" fill="#7D4927" />
      <rect x="0" y="12" width="32" height="1" fill="#7D4927" />
      <rect x="0" y="19" width="32" height="1" fill="#7D4927" />

      {/* Cream woven napkin */}
      <rect x="6" y="4" width="20" height="16" fill="#EADBC8" />
      <rect x="6" y="4" width="20" height="1" fill="#2D241E" />
      <rect x="6" y="19" width="20" height="1" fill="#2D241E" />

      {/* Plated rim with crisp dark pixel outline */}
      <rect x="8" y="6" width="16" height="12" fill="#2D241E" />
      <rect x="7" y="8" width="18" height="8" fill="#2D241E" />
      <rect x="9" y="7" width="14" height="10" fill="#F9FAFB" />
      <rect x="8" y="9" width="16" height="6" fill="#F9FAFB" />
      <rect x="10" y="8" width="12" height="8" fill="#EFE4D6" />

      {/* Plated dish + deterministic garnish */}
      <rect x="11" y="9" width="10" height="6" fill={palette.shade} />
      <rect x="12" y="9" width="8" height="5" fill={palette.main} />
      <rect x="13" y="10" width="2" height="2" fill={palette.accent} />
      <rect x="17" y="11" width="2" height="2" fill={palette.garnish} />
      <rect x="15" y="10" width="1" height="1" fill="#FFF8D6" />

      {/* Steam wisps */}
      <rect x="13" y="3" width="1" height="2" fill="#FFF8D6" opacity="0.85" />
      <rect x="18" y="2" width="1" height="2" fill="#FFF8D6" opacity="0.85" />
    </svg>
  );
}

export function PixelDishImage({ dish, variant = 'card', className = '' }) {
  const frameClass = VARIANT_CLASSES[variant] || VARIANT_CLASSES.card;
  const src = dish?.image || null;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  // Recipes without a photo go straight to the pixel-art plate (no 404 round trip).
  if (!src || failed) {
    return <PixelFallbackPortrait dish={dish} className={`${frameClass} ${className}`} />;
  }

  return (
    <img
      src={src}
      alt={dish?.title || 'Dish illustration'}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`${frameClass} ${className}`}
      style={{ imageRendering: 'pixelated' }}
    />
  );
}

export default PixelDishImage;
