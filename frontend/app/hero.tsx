export default function Hero({label, title, subtitle}: {label:string; title:string; subtitle:string}) {
  return <div className="hero relative overflow-hidden">
          <svg className="wave" viewBox="0 0 520 200" fill="none" aria-hidden="true">
            {Array.from({length: 38}, (_, i) => <path key={i}
              d={`M0 ${125-i} Q90 ${115+i*3} 185 ${70+i*2} T350 ${100-i} T540 ${110+i*2}`}
              stroke="currentColor" strokeWidth=".8" />)}
          </svg>
          <div className="relative">
            <p className="eyebrow">{label}</p>
            <h1>{title}</h1>
            <p className="muted">{subtitle}</p>
          </div>
        </div>;
}
