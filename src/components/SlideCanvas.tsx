import type { Slide } from "@/types/research";

export function SlideCanvas({ slide, className = "", label }: { slide: Slide; className?: string; label?: string }) {
  const maxVal = Math.max(...slide.chartValues, 100);
  return (
    <div className={`slide-canvas theme-${slide.theme} layout-${slide.layout} ${className}`} aria-label={label || `Slide: ${slide.title}`}>
      <div className="slide-topline">
        <span>{slide.eyebrow}</span>
        <span className="slide-brand-mark">RISETKU / LAB</span>
      </div>

      {slide.layout === "statement" && (
        <div className="slide-body statement-body">
          <div>
            <h2>{slide.title}</h2>
            <p>{slide.body}</p>
          </div>
          {(slide.metric || slide.metricLabel) && (
            <div className="slide-metric-box">
              <strong>{slide.metric}</strong>
              <span>{slide.metricLabel}</span>
            </div>
          )}
        </div>
      )}

      {slide.layout === "network" && (
        <div className="slide-body network-slide-body">
          <div>
            <h2>{slide.title}</h2>
            <p>{slide.body}</p>
          </div>
          <div className="slide-graphic-network">
            <svg viewBox="0 0 320 220" aria-hidden="true">
              <g stroke="currentColor" strokeOpacity="0.5" strokeWidth="2">
                <line x1="160" y1="110" x2="55" y2="50"/><line x1="160" y1="110" x2="265" y2="45"/>
                <line x1="160" y1="110" x2="52" y2="172"/><line x1="160" y1="110" x2="268" y2="176"/>
                <line x1="55" y1="50" x2="52" y2="172"/><line x1="265" y1="45" x2="268" y2="176"/>
                <line x1="55" y1="50" x2="110" y2="22"/><line x1="265" y1="45" x2="218" y2="22"/>
              </g>
              {[[160,110,26],[55,50,16],[265,45,18],[52,172,14],[268,176,17],[110,22,10],[218,22,11]].map(([x,y,r], i) => (
                <circle key={i} cx={x} cy={y} r={r} fill={i === 0 ? "#7fd8cc" : i % 2 ? "#eef4f8" : "#f2b84b"} stroke="#0f2233" strokeWidth="2" />
              ))}
            </svg>
            {slide.metric && <div className="network-metric"><strong>{slide.metric}</strong><span>{slide.metricLabel}</span></div>}
          </div>
        </div>
      )}

      {slide.layout === "bullets" && (
        <div className="slide-body bullets-slide-body">
          <div>
            <h2>{slide.title}</h2>
            <p>{slide.body}</p>
            <ul>{slide.bullets.map((b, i) => <li key={i}>{b}</li>)}</ul>
          </div>
          {slide.metric && <div className="side-stat"><strong>{slide.metric}</strong><span>{slide.metricLabel}</span></div>}
        </div>
      )}

      {slide.layout === "chart" && (
        <div className="slide-body chart-slide-body">
          <div className="chart-copy">
            <h2>{slide.title}</h2>
            <p>{slide.body}</p>
            {slide.metric && <div className="chart-stat-line"><strong>{slide.metric}</strong><span>{slide.metricLabel}</span></div>}
          </div>
          <div className="bar-chart" role="img" aria-label={`Grafik batang: ${slide.chartLabels.map((l, i) => `${l} ${slide.chartValues[i]}`).join(", ")}`}>
            {slide.chartValues.map((v, i) => (
              <div className="bar-col" key={`${i}-${slide.chartLabels[i]}`}>
                <span className="bar-val">{v}</span>
                <div className="bar-track"><div className="bar-fill" style={{ height: `${Math.max(8, (v / maxVal) * 100)}%` }} /></div>
                <span className="bar-label">{slide.chartLabels[i]}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {slide.layout === "quote" && (
        <div className="slide-body quote-body">
          <span className="quote-mark">“</span>
          <h2>{slide.title}</h2>
          <p>{slide.body}</p>
        </div>
      )}

      <div className="slide-bottomline"><span>PENGETAHUAN BUKAN TUMPUKAN. IA KONSTELASI.</span></div>
    </div>
  );
}
