import React from 'react';

const techItems = [
  { label: 'Python 3.10+', dot: '#FFE873' },
  { label: 'FastAPI', dot: '#009688' },
  { label: 'Next.js 14', dot: '#FFFFFF' },
  { label: 'TypeScript', dot: '#3178C6' },
  { label: 'React 18', dot: '#61DAFB' },
  { label: 'SQLAlchemy', dot: '#D71F00' },
  { label: 'JWT Auth', dot: '#FB015B' },
  { label: 'Tailwind CSS', dot: '#38BDF8' },
  { label: 'PostgreSQL', dot: '#336791' },
  { label: 'Docker', dot: '#2496ED' },
  { label: 'Pydantic', dot: '#E92063' },
  { label: 'Zod Validation', dot: '#1B3D6F' },
];

const LogoLoop: React.FC = () => {
  const doubled = [...techItems, ...techItems];

  return (
    <div className="w-full overflow-hidden py-8 relative">
      {/* Edge fades */}
      <div className="absolute left-0 top-0 h-full w-32 bg-gradient-to-r from-primary-500 to-transparent z-10 pointer-events-none" />
      <div className="absolute right-0 top-0 h-full w-32 bg-gradient-to-l from-primary-500 to-transparent z-10 pointer-events-none" />

      <p className="text-center text-beige-400/50 text-xs uppercase tracking-widest mb-5 font-medium">
        Built with modern stack
      </p>

      <div className="logo-marquee flex gap-5" style={{ width: 'max-content' }}>
        {doubled.map((tech, i) => (
          <div
            key={i}
            className="flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-primary-900/40 border border-beige-200/10 flex-shrink-0 hover:border-beige-200/25 transition-colors cursor-default"
          >
            <span
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ background: tech.dot }}
            />
            <span className="text-sm font-medium text-beige-300 whitespace-nowrap">
              {tech.label}
            </span>
          </div>
        ))}
      </div>

      <style jsx>{`
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .logo-marquee {
          animation: marquee 35s linear infinite;
        }
        .logo-marquee:hover {
          animation-play-state: paused;
        }
      `}</style>
    </div>
  );
};

export default LogoLoop;
