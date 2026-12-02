import React from 'react';

// Tiny pixel-art kitchen scenes for Cook Mode. The scene is chosen from the
// words in the current step, so no recipe data needs to change.
// All motion is CSS (see .cook-* rules in index.css) and respects reduced motion.

const FLAME = ['#E4574F', '#F5C443'];
const METAL = '#8D99A3';
const METAL_LIGHT = '#AEB9C2';
const WOOD = '#B57A4E';
const WOOD_DARK = '#8B5A36';
const INK = '#2C241E';
const MILK = '#FFFDF5';

function Flames({ x = 64, y = 74 }) {
  return (
    <g>
      {[0, 1, 2].map((i) => (
        <g
          key={i}
          className="cook-flame"
          style={{ animationDelay: `${i * 130}ms` }}
        >
          <rect x={x + i * 14} y={y} width="10" height={18} fill={FLAME[0]} />
          <rect x={x + i * 14 + 3} y={y + 6} width="4" height={12} fill={FLAME[1]} />
        </g>
      ))}
    </g>
  );
}

function Steam({ x = 60, y = 26 }) {
  return (
    <g>
      {[0, 1, 2].map((i) => (
        <rect
          key={i}
          className="cook-steam"
          style={{ animationDelay: `${i * 620}ms` }}
          x={x + i * 18}
          y={y}
          width="5"
          height="14"
          fill={MILK}
        />
      ))}
    </g>
  );
}

function FryScene() {
  return (
    <g>
      <rect x="16" y="96" width="128" height="4" fill={INK} opacity="0.15" />
      <Flames x={62} y={70} />
      <rect x="112" y="62" width="30" height="7" fill={INK} />
      <rect x="32" y="62" width="84" height="10" fill="#4A433C" />
      <rect x="36" y="57" width="76" height="7" fill="#6B6157" />
      {[
        [48, '#6BAF5D'],
        [64, '#E4574F'],
        [80, '#F5C443'],
        [96, '#6BAF5D'],
      ].map(([x, color], i) => (
        <rect
          key={x}
          className="cook-bob"
          style={{ animationDelay: `${i * 180}ms` }}
          x={x}
          y="52"
          width="9"
          height="6"
          fill={color}
        />
      ))}
      {[
        [44, 40],
        [62, 34],
        [86, 38],
        [104, 32],
      ].map(([x, y], i) => (
        <rect
          key={x}
          className="cook-sizzle"
          style={{ animationDelay: `${i * 240}ms` }}
          x={x}
          y={y}
          width="4"
          height="4"
          fill={FLAME[1]}
        />
      ))}
    </g>
  );
}

function BoilScene() {
  return (
    <g>
      <rect x="16" y="96" width="128" height="4" fill={INK} opacity="0.15" />
      <Flames x={62} y={80} />
      <rect x="26" y="54" width="10" height="7" fill={METAL} />
      <rect x="124" y="54" width="10" height="7" fill={METAL} />
      <rect x="38" y="52" width="84" height="30" fill={METAL} />
      <rect x="42" y="56" width="76" height="22" fill="#A7D8FF" />
      {[
        [52, 68],
        [74, 62],
        [98, 70],
        [110, 64],
      ].map(([x, y], i) => (
        <rect
          key={x}
          className="cook-bubble"
          style={{ animationDelay: `${i * 300}ms` }}
          x={x}
          y={y}
          width="6"
          height="6"
          fill={MILK}
        />
      ))}
      <rect x="34" y="46" width="92" height="8" fill={METAL_LIGHT} />
      <Steam x={62} y={24} />
    </g>
  );
}

function PourScene() {
  return (
    <g>
      <rect x="16" y="96" width="128" height="4" fill={INK} opacity="0.15" />
      <rect x="72" y="0" width="16" height="6" fill={INK} />
      <rect x="66" y="6" width="28" height="28" fill="#A7D8FF" />
      <rect x="70" y="14" width="20" height="9" fill="#F5E6D3" />
      <rect
        className="cook-pour"
        x="78"
        y="34"
        width="5"
        height="28"
        fill={MILK}
      />
      <rect x="60" y="62" width="40" height="34" fill="#EAF6FF" />
      <rect
        className="cook-fill"
        x="64"
        y="68"
        width="32"
        height="24"
        fill={MILK}
      />
      <rect
        x="60"
        y="62"
        width="40"
        height="34"
        fill="none"
        stroke={INK}
        strokeWidth="4"
      />
      <rect
        className="cook-bubble"
        x="72"
        y="74"
        width="5"
        height="5"
        fill="#A7D8FF"
      />
      <rect
        className="cook-bubble"
        style={{ animationDelay: '400ms' }}
        x="84"
        y="78"
        width="4"
        height="4"
        fill="#A7D8FF"
      />
    </g>
  );
}

function StirScene() {
  return (
    <g>
      <rect x="16" y="96" width="128" height="4" fill={INK} opacity="0.15" />
      <rect x="42" y="64" width="76" height="12" fill={WOOD} />
      <rect x="48" y="76" width="64" height="12" fill={WOOD_DARK} />
      <rect x="48" y="66" width="64" height="6" fill="#6BAF5D" />
      {[
        [54, 62, '#E4574F'],
        [90, 62, '#F5C443'],
        [72, 60, '#6BAF5D'],
      ].map(([x, y, color], i) => (
        <rect
          key={x}
          className="cook-bob"
          style={{ animationDelay: `${i * 220}ms` }}
          x={x}
          y={y}
          width="8"
          height="6"
          fill={color}
        />
      ))}
      <g className="cook-stir">
        <rect x="77" y="30" width="6" height="34" fill="#C9D2DA" />
        <rect x="70" y="26" width="20" height="10" fill="#C9D2DA" />
      </g>
    </g>
  );
}

function ChopScene() {
  return (
    <g>
      <rect x="16" y="96" width="128" height="4" fill={INK} opacity="0.15" />
      <rect x="28" y="74" width="104" height="14" fill={WOOD} />
      <rect x="28" y="86" width="104" height="5" fill={WOOD_DARK} />
      <rect x="48" y="66" width="22" height="10" fill="#6BAF5D" />
      <rect x="78" y="68" width="16" height="8" fill="#E4574F" />
      <g className="cook-chop">
        <rect x="62" y="34" width="40" height="10" fill="#C9D2DA" />
        <rect x="98" y="35" width="20" height="8" fill={INK} />
      </g>
      {[
        [42, 56],
        [58, 50],
        [104, 54],
      ].map(([x, y], i) => (
        <rect
          key={x}
          className="cook-sizzle"
          style={{ animationDelay: `${i * 280}ms` }}
          x={x}
          y={y}
          width="4"
          height="4"
          fill="#6BAF5D"
        />
      ))}
    </g>
  );
}

function BakeScene() {
  return (
    <g>
      <rect x="16" y="96" width="128" height="4" fill={INK} opacity="0.15" />
      <Steam x={64} y={16} />
      <rect x="44" y="34" width="72" height="58" fill={METAL} />
      <rect x="50" y="40" width="60" height="42" fill={INK} />
      <rect className="cook-glow" x="56" y="46" width="48" height="28" fill="#F5C443" />
      <rect x="62" y="58" width="16" height="8" fill="#B57A4E" />
      <rect x="82" y="58" width="16" height="8" fill="#B57A4E" />
      <rect x="58" y="86" width="12" height="4" fill={METAL_LIGHT} />
      <rect x="90" y="86" width="12" height="4" fill={METAL_LIGHT} />
      <rect x="46" y="90" width="68" height="4" fill={METAL_LIGHT} />
      <rect x="100" y="36" width="6" height="3" fill="#F5C443" />
    </g>
  );
}

function ServeScene() {
  return (
    <g>
      <rect x="16" y="96" width="128" height="4" fill={INK} opacity="0.15" />
      <Steam x={62} y={22} />
      <rect x="38" y="76" width="84" height="8" fill="#EAF6FF" stroke={INK} strokeWidth="3" />
      <rect x="46" y="72" width="68" height="5" fill={METAL_LIGHT} />
      <rect className="cook-bob" x="62" y="64" width="36" height="8" fill="#6BAF5D" />
      <rect className="cook-bob" style={{ animationDelay: '220ms' }} x="66" y="56" width="28" height="8" fill="#E4574F" />
      <rect className="cook-bob" style={{ animationDelay: '440ms' }} x="70" y="48" width="20" height="8" fill="#F5C443" />
    </g>
  );
}

const SCENE_RULES = [
  ['chop', /\b(chop|cut|slice|dice|mince|grate|peel)\b/i],
  ['stir', /\b(stir|mix|whisk|beat|fold|combine|mash)\b/i],
  ['boil', /\b(boil|simmer|steam|pressure cook|bubble)\b/i],
  ['fry', /\b(fry|saute|sauté|tawa|pan|temper|tadka|sizzle)\b/i],
  ['pour', /\b(pour|milk|lassi|smoothie|shake|juice|glass|cup|chai|tea|coffee)\b/i],
  ['bake', /\b(bake|oven|roast|grill|toast)\b/i],
  ['serve', /\b(serve|plate|garnish|sprinkle)\b/i],
];

const SCENE_META = {
  chop: { Scene: ChopScene, caption: 'CHOP CHOP' },
  stir: { Scene: StirScene, caption: 'STIR IT' },
  boil: { Scene: BoilScene, caption: 'SIMMER' },
  fry: { Scene: FryScene, caption: 'SIZZLE' },
  pour: { Scene: PourScene, caption: 'POUR' },
  bake: { Scene: BakeScene, caption: 'BAKE' },
  serve: { Scene: ServeScene, caption: 'SERVE' },
};

export function cookingSceneFor(text = '') {
  const match = SCENE_RULES.find(([, re]) => re.test(String(text || '')));
  return match ? match[0] : 'fry';
}

export function CookingScene({ text = '', className = '' }) {
  const { Scene, caption } = SCENE_META[cookingSceneFor(text)];
  return (
    <div
      className={`pixel-box-sm relative overflow-hidden bg-[#F5E6D3] dark:bg-[#1B1917] ${className}`}
    >
      <svg
        viewBox="0 0 160 104"
        role="img"
        aria-label={`Animated pixel kitchen: ${caption}`}
        shapeRendering="crispEdges"
        className="h-24 w-full sm:h-28"
      >
        <Scene />
      </svg>
      <span className="absolute right-2 bottom-1 font-pixel text-[8px] text-[#B57A4E] dark:text-[#D9A773]">
        {caption}
      </span>
    </div>
  );
}
