import { startingPoints } from "./game";

const maximum = startingPoints.Hard;
const peak = 2_000;

function x(score: number) {
  return 20 + 320 * score / maximum;
}

// Illustrative curve with a longer tail below 2,000, not player data.
function y(score: number) {
  const spread = score < peak ? 1_100 : 600;
  return 104 - 72 * Math.exp(-0.5 * ((score - peak) / spread) ** 2);
}

const curve = Array.from({ length: 101 }, (_, i) => {
  const score = maximum * i / 100;
  return `${x(score)},${y(score)}`;
}).join(" ");

export default function ScoreCurve({ score }: { score: number }) {
  const pointX = x(score);
  const pointY = y(score);

  return (
    <svg
      className="mx-auto w-full max-w-[360px]"
      viewBox="0 0 360 136"
      role="img"
      aria-label={`Your score: ${score.toLocaleString("en-US")} on a scale from 0 to 5,000. The curve peaks at 2,000.`}
    >
      <defs>
        <linearGradient id="score-fill" x2="0" y2="1">
          <stop stopColor="#ee5727" stopOpacity=".32" />
          <stop offset="1" stopColor="#ee5727" stopOpacity=".04" />
        </linearGradient>
      </defs>
      <polygon points={`20,108 ${curve} 340,108`} fill="url(#score-fill)" />
      <path d="M20 108H340" stroke="#aaa99f" />
      {[0, 1000, 2000, 3000, 4000, 5000].map((tick) => (
        <text key={tick} x={x(tick)} y="126" textAnchor="middle" fontSize="12" fill="#51524b">
          {tick.toLocaleString("en-US")}
        </text>
      ))}
      <polyline points={curve} fill="none" stroke="#d95322" strokeWidth="2.5" strokeLinecap="round" />
      <line x1={pointX} y1={pointY} x2={pointX} y2="108" stroke="currentColor" strokeDasharray="3 3" />
      <circle cx={pointX} cy={pointY} r="6" fill="currentColor" stroke="#fffdf6" strokeWidth="2" />
      <text x={pointX} y={pointY - 13} textAnchor="middle" fontSize="13" fontWeight="700">You</text>
    </svg>
  );
}
