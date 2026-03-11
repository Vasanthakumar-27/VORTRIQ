'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import GooeyNav from '../components/GooeyNav';
import {
  Code2, Bug, Timer, TrendingUp, ChevronRight, Sparkles, Zap, Shield, Cpu,
  Terminal, AlertTriangle, GitBranch, BookOpen, Target, BarChart3, ArrowRight,
  ExternalLink, Github, Linkedin, Mail, Users, MessageSquare, Map, GraduationCap,
  Layers, DollarSign,
} from 'lucide-react';
import DecryptedText from '../components/DecryptedText';
import VariableProximity from '../components/VariableProximity';
import LogoLoop from '../components/LogoLoop';

type NavDropdownItem = { icon: React.ElementType; title: string; desc: string; href?: string };

const NAV_DROPDOWN: (NavDropdownItem[] | null)[] = [
  // How It Works
  [
    { icon: BookOpen,    title: 'Step 1: Learn',    desc: 'Understand concepts with focused, real-world examples', href: '#how-it-works' },
    { icon: Code2,       title: 'Step 2: Practice', desc: 'Solve bug scenarios and coding challenges hands-on', href: '#how-it-works' },
    { icon: TrendingUp,  title: 'Step 3: Perform',  desc: 'Track progress with live stats and skill streaks', href: '#how-it-works' },
  ],
  // Features
  [
    { icon: Bug,         title: 'Debug Mode',  desc: 'Hunt and fix real production-style bugs in Python', href: '#features' },
    { icon: Timer,       title: 'Speed Mode',  desc: 'Build coding velocity under realistic time pressure', href: '#features' },
    { icon: Code2,       title: 'Build Mode',  desc: 'Write functions from scratch with test-driven challenges', href: '#features' },
  ],
  // Curriculum
  [
    { icon: Cpu,           title: 'Python Core',   desc: 'Variables, loops, functions, classes & OOP', href: '#curriculum' },
    { icon: AlertTriangle, title: 'Bug Patterns',  desc: 'Off-by-one, type errors, logic and scope bugs', href: '#curriculum' },
    { icon: GitBranch,     title: 'Algorithms',    desc: 'Lists, dicts, sorting & searching problems', href: '#curriculum' },
  ],
  // Learning
  [
    { icon: GraduationCap, title: 'Challenge Browser', desc: 'Browse all 50+ scenarios by difficulty and topic', href: '/learning' },
    { icon: Layers,        title: 'Skill Tracks',      desc: 'Structured paths from beginner to advanced Python', href: '#curriculum' },
    { icon: BarChart3,     title: 'Your Progress',     desc: 'View your stats, streaks, and completed scenarios', href: '/dashboard' },
  ],
  // Community
  [
    { icon: MessageSquare, title: 'Discord',     desc: 'Join our live community of engineers and learners', href: '#' },
    { icon: Users,         title: 'Leaderboard', desc: 'Compete with peers and climb the global rankings', href: '#' },
    { icon: Map,           title: 'Roadmap',     desc: 'See what features and languages are coming next', href: '#' },
  ],
  // About — no dropdown
  null,
];

// ── Shared animation variants ──────────────────────────────────────────────
const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const fadeUp = {
  hidden: { opacity: 0, y: 48 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } },
};
const stagger = {
  hidden: {},
  show:   { transition: { staggerChildren: 0.10 } },
};
const fadeLeft  = { hidden: { opacity: 0, x: -48 }, show: { opacity: 1, x: 0, transition: { duration: 0.55, ease: EASE } } };
const fadeRight = { hidden: { opacity: 0, x:  48 }, show: { opacity: 1, x: 0, transition: { duration: 0.55, ease: EASE } } };

export default function Home() {
  const heroProximityRef = useRef<HTMLDivElement>(null);
  const whyProximityRef = useRef<HTMLDivElement>(null);
  const [activeNavIndex, setActiveNavIndex] = useState(0);
  const [openNav, setOpenNav] = useState<number | null>(null);

  const scrollTo = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

  return (
    <main className="min-h-screen bg-primary-500 bg-grid overflow-hidden">

      {/* -- ANNOUNCEMENT BANNER ----------------------------------- */}
      <div className="bg-gradient-to-r from-secondary-600 via-secondary-500 to-secondary-600 text-beige-100">
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center justify-center gap-3 text-sm font-medium flex-wrap">
          <Zap size={14} className="text-beige-200 flex-shrink-0" />
          <span>
            <span className="opacity-75">Beta Launch:</span> Python debugging simulations are now live
          </span>
          <span className="text-beige-300">·</span>
          <Link
            href="/register"
            className="font-bold underline underline-offset-2 hover:text-beige-50 transition-colors flex items-center gap-1"
          >
            Join free <ArrowRight size={12} />
          </Link>
        </div>
      </div>

      {/* -- NAVIGATION --------------------------------------------- */}
      <nav className="glass sticky top-0 w-full z-50 border-b border-dark-700/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-secondary-500 rounded-xl animate-glow-pulse" />
                <div className="absolute inset-0 bg-gradient-to-br from-primary-400 to-secondary-500 rounded-xl blur-lg opacity-50" />
              </div>
              <span className="text-2xl font-bold gradient-text">VORTRIQ</span>
            </div>
            {/* Nav with content dropdown panels */}
            <div
              className="hidden md:flex items-center relative"
              onMouseLeave={() => setOpenNav(null)}
            >
              <GooeyNav
                items={[
                  { label: 'How It Works', onClick: () => { setActiveNavIndex(0); scrollTo('how-it-works'); setOpenNav(null); } },
                  { label: 'Features',     onClick: () => { setActiveNavIndex(1); scrollTo('features'); setOpenNav(null); } },
                  { label: 'Curriculum',   onClick: () => { setActiveNavIndex(2); scrollTo('curriculum'); setOpenNav(null); } },
                  { label: 'Learning',     onClick: () => { setActiveNavIndex(3); window.location.href = '/learning'; setOpenNav(null); } },
                  { label: 'Community',    onClick: () => { setActiveNavIndex(4); setOpenNav(null); } },
                  { label: 'About',        onClick: () => { setActiveNavIndex(5); scrollTo('about'); setOpenNav(null); } },
                ]}
                activeIndex={activeNavIndex}
                blobClassName="bg-white/12"
                onItemHover={(i) => setOpenNav(i)}
              />

              {/* Dropdown content panel */}
              {openNav !== null && NAV_DROPDOWN[openNav] && (
                <div
                  className="absolute top-full left-1/2 -translate-x-1/2 mt-1 w-[460px] glass border border-dark-700/40 rounded-2xl p-3 z-50 animate-fade-in"
                  onMouseEnter={() => setOpenNav(openNav)}
                  onMouseLeave={() => setOpenNav(null)}
                >
                  <div className="grid grid-cols-3 gap-2">
                    {NAV_DROPDOWN[openNav]!.map(({ icon: Icon, title, desc, href }) => (
                      <button
                        key={title}
                        type="button"
                        onClick={() => {
                          if (href?.startsWith('/')) { window.location.href = href; }
                          else if (href) { scrollTo(href.slice(1)); }
                          setOpenNav(null);
                        }}
                        className="flex flex-col gap-1.5 p-3 rounded-xl hover:bg-white/6 transition-colors text-left group cursor-pointer"
                      >
                        <div className="w-7 h-7 flex items-center justify-center rounded-lg bg-primary-400/15 group-hover:bg-primary-400/25 transition-colors">
                          <Icon size={15} className="text-primary-300" />
                        </div>
                        <span className="text-beige-100 text-xs font-semibold leading-tight">{title}</span>
                        <span className="text-beige-500 text-xs leading-snug">{desc}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="flex items-center gap-3">
              <Link href="/login"    className="btn-ghost text-sm">Sign In</Link>
              <Link href="/register" className="btn-accent flex items-center gap-1.5 text-sm py-2 px-4">
                <Sparkles size={14} />
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* -- HERO SECTION (two-column) ------------------------------ */}
      <section className="relative pt-16 pb-12 px-4 animate-fade-in">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center min-h-[80vh]">

            {/* Left – copy */}
            <div className="text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary-500/15 border border-secondary-500/25 mb-8">
                <Zap className="text-secondary-400" size={14} />
                <span className="text-sm text-secondary-300 font-medium">Real-World Engineer Training Platform</span>
              </div>

              <h1 className="text-5xl lg:text-7xl font-extrabold mb-6 leading-none tracking-tight">
                <DecryptedText
                  text="Build Real"
                  animateOn="view"
                  speed={30}
                  className="text-beige-100 block"
                />
                <DecryptedText
                  text="Engineering Skills"
                  animateOn="view"
                  speed={25}
                  className="gradient-text block"
                />
              </h1>

              <div ref={heroProximityRef} style={{ position: 'relative' }} className="mb-6 cursor-default">
                <VariableProximity
                  label="VORTRIQ is a hands-on coding platform where developers learn, practice, and master real-world debugging and problem-solving through interactive simulations."
                  className="text-xl text-beige-400 max-w-lg mx-auto lg:mx-0 leading-relaxed block"
                  fromFontVariationSettings="'wght' 400, 'opsz' 9"
                  toFontVariationSettings="'wght' 800, 'opsz' 40"
                  containerRef={heroProximityRef as React.RefObject<HTMLElement>}
                  radius={220}
                  falloff="ease"
                />
              </div>

              <p className="text-beige-500 text-base max-w-lg mx-auto lg:mx-0 mb-10 leading-relaxed">
                Stop relying only on tutorials. Train your coding skills with realistic challenges designed to improve your thinking, debugging, and engineering confidence.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start mb-12">
                <Link
                  href="/register"
                  className="btn-accent text-base py-3.5 px-7 flex items-center justify-center gap-2 group"
                >
                  <Sparkles size={18} />
                  <DecryptedText text="Start Practicing" animateOn="hover" speed={20} />
                  <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
                </Link>
                <a
                  href="#how-it-works"
                  className="btn-outline text-base py-3.5 px-7 flex items-center justify-center gap-2"
                >
                  <DecryptedText text="See How It Works" animateOn="hover" speed={20} />
                </a>
              </div>

              {/* Quick stats */}
              <div className="flex flex-wrap justify-center lg:justify-start gap-8 pt-6 border-t border-beige-200/10">
                {[
                  { value: '3',      label: 'Training Modes' },
                  { value: '50+',    label: 'Bug Scenarios'  },
                  { value: '100%',   label: 'Real Problems'  },
                  { value: 'Python', label: 'v1.0 Focus'     },
                ].map(({ value, label }) => (
                  <div key={label} className="text-center">
                    <div className="text-2xl font-bold gradient-text">{value}</div>
                    <div className="text-xs text-beige-500 mt-0.5">{label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right – terminal visual */}
            <div className="relative animate-fade-in animation-delay-400">
              <div className="absolute -top-8 -right-8 w-40 h-40 bg-secondary-500/15 rounded-full blur-3xl animate-pulse-glow pointer-events-none" />
              <div className="absolute -bottom-8 -left-8 w-52 h-52 bg-primary-400/10 rounded-full blur-3xl animate-pulse-glow animation-delay-200 pointer-events-none" />

              <div className="card-glow relative z-10">
                {/* Terminal titlebar */}
                <div className="flex items-center gap-2 mb-5 pb-4 border-b border-beige-200/10">
                  <div className="w-3 h-3 rounded-full bg-red-500/80" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
                  <div className="w-3 h-3 rounded-full bg-green-500/80" />
                  <div className="ml-4 flex items-center gap-2">
                    <Terminal size={12} className="text-beige-400" />
                    <span className="text-beige-400 text-sm font-mono">
                      <DecryptedText text="debug_challenge.py" animateOn="view" speed={45} />
                    </span>
                  </div>
                  <div className="ml-auto flex items-center gap-2">
                    <span className="badge-secondary text-xs">Level 2</span>
                    <span className="text-red-400 text-xs font-mono animate-pulse">? REC</span>
                  </div>
                </div>

                {/* Code */}
                <pre className="text-left font-mono text-sm overflow-x-auto leading-relaxed">
                  <code>
                    <span className="text-beige-500 select-none">1  </span><span className="text-secondary-400">def</span>{' '}<span className="text-primary-300">calculate_average</span><span className="text-beige-300">(numbers):</span>{'\n'}
                    <span className="text-beige-500 select-none">2  </span>{'    '}<span className="text-beige-400"># Returns average of a list</span>{'\n'}
                    <span className="text-beige-500 select-none">3  </span>{'    '}<span className="text-beige-300">total = </span><span className="text-primary-300">0</span>{'\n'}
                    <span className="text-beige-500 select-none">4  </span>{'    '}<span className="text-secondary-400">for</span>{' num '}<span className="text-secondary-400">in</span>{' numbers:'}{'\n'}
                    <span className="text-beige-500 select-none">5  </span>{'        '}<span className="text-beige-300">total += num</span>{'\n'}
                    <span className="text-beige-500 select-none bg-red-500/10 block px-1">6  </span>{'    '}<span className="text-secondary-400">return</span>{' total / '}<span className="text-red-400 animate-pulse">len</span><span className="text-beige-300">(numbers)</span>{'  '}<span className="text-red-300 text-xs"># Bug!</span>{'\n'}
                    <span className="text-beige-500 select-none">7  </span>{'\n'}
                    <span className="text-beige-500 select-none">8  </span><span className="text-beige-300">result = calculate_average(</span><span className="text-primary-300">[]</span><span className="text-beige-300">)</span>
                  </code>
                </pre>

                {/* Error hint */}
                <div className="mt-5 pt-4 border-t border-beige-200/10 flex items-center gap-2 flex-wrap">
                  <AlertTriangle size={14} className="text-red-400 flex-shrink-0" />
                  <span className="text-red-300 text-xs font-mono">ZeroDivisionError: division by zero — line 6</span>
                  <span className="ml-auto text-beige-500 text-xs italic">Can you fix it?</span>
                </div>
              </div>

              {/* Floating badge */}
              <div className="absolute -bottom-4 -right-4 card px-4 py-2 flex items-center gap-2 border-secondary-500/30 shadow-lg shadow-black/30">
                <Bug size={14} className="text-secondary-400" />
                <span className="text-beige-200 text-xs font-medium">Practice Mode Active</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* -- LOGO LOOP ---------------------------------------------- */}
      <LogoLoop />

      {/* -- PROBLEM SECTION --------------------------------------- */}
      <section className="relative py-24 px-4">
        <motion.div
          className="max-w-4xl mx-auto text-center"
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.25 }}
        >
          <span className="badge-secondary mb-6 inline-block">The Problem</span>
          <h2 className="text-4xl md:text-5xl font-bold mb-8">
            <DecryptedText text="Why Traditional Coding Learning Falls Short" animateOn="view" speed={25} className="text-beige-100" />
          </h2>
          <div className="space-y-5 text-beige-400 text-lg leading-relaxed max-w-3xl mx-auto">
            <p>Most developers learn coding through tutorials and basic exercises. But real engineering work involves debugging complex systems, fixing unexpected errors, and making decisions under pressure.</p>
            <p>This gap between learning and real-world problem solving often leaves developers unprepared.</p>
            <p className="text-beige-100 font-semibold text-xl">VORTRIQ bridges that gap.</p>
          </div>
        </motion.div>
      </section>

      {/* -- WHAT IS VORTRIQ ----------------------------------------- */}
      <section className="relative py-20 px-4 bg-primary-600/10">
        <motion.div
          className="max-w-4xl mx-auto text-center"
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.25 }}
        >
          <span className="badge-primary mb-6 inline-block">About</span>
          <h2 className="text-4xl md:text-5xl font-bold mb-8">
            <DecryptedText text="What is VORTRIQ?" animateOn="view" speed={30} className="text-beige-100" />
          </h2>
          <div className="space-y-4 text-beige-400 text-lg leading-relaxed">
            <p>VORTRIQ is an interactive learning platform designed to build real engineering capability. Instead of passive tutorials, VORTRIQ provides hands-on coding environments where developers solve realistic problems and improve their technical thinking.</p>
            <p>From beginners to experienced developers, VORTRIQ helps you develop the skills needed to perform in real development environments.</p>
          </div>
        </motion.div>
      </section>

      {/* -- HOW IT WORKS ------------------------------------------- */}
      <section id="how-it-works" className="relative py-24 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <span className="badge-beige mb-4 inline-block">Simple Process</span>
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              <DecryptedText text="How It Works" animateOn="view" speed={30} className="text-beige-100" />
            </h2>
            <p className="text-xl text-beige-400">Three steps to becoming a better developer</p>
          </div>

          <motion.div
            className="grid md:grid-cols-3 gap-8"
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.15 }}
          >
            {[
              {
                step: '01', icon: BookOpen, title: 'Step 1 – Learn',
                desc: 'Understand core programming concepts through guided exercises designed to strengthen your foundation.',
                iconClass: 'text-primary-300', bgClass: 'bg-primary-500/15 group-hover:bg-primary-500/25',
                numClass: 'text-primary-500/10',
              },
              {
                step: '02', icon: Bug, title: 'Step 2 – Practice',
                desc: 'Solve real debugging scenarios that simulate real development challenges.',
                iconClass: 'text-secondary-300', bgClass: 'bg-secondary-500/15 group-hover:bg-secondary-500/25',
                numClass: 'text-secondary-500/10',
              },
              {
                step: '03', icon: BarChart3, title: 'Step 3 – Perform',
                desc: 'Test your skills under timed challenges that measure your ability to think and solve problems like a professional developer.',
                iconClass: 'text-secondary-400', bgClass: 'bg-secondary-500/15 group-hover:bg-secondary-500/25',
                numClass: 'text-secondary-500/10',
              },
            ].map(({ step, icon: Icon, title, desc, iconClass, bgClass, numClass }) => (
              <motion.div key={step} variants={fadeUp} className="relative group card-hover p-8 text-center">
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 transition-all ${bgClass}`}>
                  <Icon className={iconClass} size={28} />
                </div>
                <div className={`text-8xl font-black absolute -top-3 left-5 ${numClass} font-mono leading-none pointer-events-none`}>
                  {step}
                </div>
                <h3 className="text-xl font-bold text-beige-100 mb-3">
                  <DecryptedText text={title} animateOn="hover" speed={25} />
                </h3>
                <p className="text-beige-400 leading-relaxed text-sm">{desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* -- THREE MODES -------------------------------------------- */}
      <section id="features" className="relative py-24 px-4 bg-primary-600/10">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="badge-primary mb-4 inline-block">Training Modes</span>
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              <DecryptedText text="Three Powerful Learning Modes" animateOn="view" speed={30} className="text-beige-100" />
            </h2>
            <p className="text-xl text-beige-400 max-w-2xl mx-auto">
              Progressive training that takes you from beginner to production-ready engineer.
            </p>
          </div>

          <motion.div
            className="flex flex-col md:flex-row gap-8 items-stretch"
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.15 }}
          >
            {/* Learning */}
            <motion.div variants={fadeUp} className="group card-hover cursor-pointer flex-1 flex flex-col items-center p-8 hover:-translate-y-2 transition-transform duration-300">
              <div className="icon-primary mb-6"><Code2 size={32} /></div>
              <div className="badge-primary mb-4">Guided · Beginner</div>
              <h3 className="text-2xl font-bold mb-3 text-beige-100 group-hover:text-primary-300 transition-colors">
                <DecryptedText text="Learning Mode" animateOn="hover" speed={25} />
              </h3>
              <p className="text-beige-400 leading-relaxed text-center text-sm flex-1">
                Perfect for beginners. Step-by-step exercises help you understand coding concepts and debugging fundamentals.
              </p>
              <div className="mt-6 pt-6 border-t border-beige-200/10 w-full text-center opacity-0 group-hover:opacity-100 transition-opacity">
                <span className="flex items-center justify-center gap-1 text-primary-400 text-sm font-medium">
                  <DecryptedText text="Start Learning" animateOn="hover" speed={20} />
                  <ChevronRight size={14} />
                </span>
              </div>
            </motion.div>

            {/* Practice */}
            <motion.div variants={fadeUp} className="group card-hover cursor-pointer flex-1 flex flex-col items-center p-8 hover:-translate-y-2 transition-transform duration-300">
              <div className="icon-secondary mb-6"><Bug size={32} /></div>
              <div className="badge-secondary mb-4">Hands-On · Intermediate</div>
              <h3 className="text-2xl font-bold mb-3 text-beige-100 group-hover:text-secondary-300 transition-colors">
                <DecryptedText text="Practice Mode" animateOn="hover" speed={25} />
              </h3>
              <p className="text-beige-400 leading-relaxed text-center text-sm flex-1">
                Work through realistic debugging scenarios and improve your problem-solving abilities.
              </p>
              <div className="mt-6 pt-6 border-t border-beige-200/10 w-full text-center opacity-0 group-hover:opacity-100 transition-opacity">
                <span className="flex items-center justify-center gap-1 text-secondary-400 text-sm font-medium">
                  <DecryptedText text="Start Practicing" animateOn="hover" speed={20} />
                  <ChevronRight size={14} />
                </span>
              </div>
            </motion.div>

            {/* Challenge */}
            <motion.div variants={fadeUp} className="group card-hover cursor-pointer flex-1 flex flex-col items-center p-8 hover:-translate-y-2 transition-transform duration-300">
              <div className="icon-accent mb-6"><Timer size={32} /></div>
              <div className="badge-accent mb-4">Timed · Advanced</div>
              <h3 className="text-2xl font-bold mb-3 text-beige-100 group-hover:text-secondary-300 transition-colors">
                <DecryptedText text="Challenge Mode" animateOn="hover" speed={25} />
              </h3>
              <p className="text-beige-400 leading-relaxed text-center text-sm flex-1">
                Timed simulations designed to test your engineering skills under pressure.
              </p>
              <div className="mt-6 pt-6 border-t border-beige-200/10 w-full text-center opacity-0 group-hover:opacity-100 transition-opacity">
                <span className="flex items-center justify-center gap-1 text-secondary-400 text-sm font-medium">
                  <DecryptedText text="Take Challenge" animateOn="hover" speed={20} />
                  <ChevronRight size={14} />
                </span>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* -- KEY FEATURES ------------------------------------------ */}
      <section className="relative py-24 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="badge-beige mb-4 inline-block">Platform</span>
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              <DecryptedText text="Features Built for Real Developers" animateOn="view" speed={30} className="text-beige-100" />
            </h2>
          </div>
          <motion.div
            className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.1 }}
          >
            {[
              { icon: Code2,      color: 'text-primary-400',   bg: 'bg-primary-500/15',   title: 'Real-World Coding Challenges',   desc: 'Practice solving realistic programming problems instead of artificial exercises.' },
              { icon: Terminal,   color: 'text-secondary-400', bg: 'bg-secondary-500/15', title: 'Interactive Coding Environment',  desc: 'Write and run code directly in the platform while learning and experimenting.' },
              { icon: TrendingUp, color: 'text-green-400',     bg: 'bg-green-500/15',     title: 'Performance Tracking',           desc: 'Track your progress, analyze mistakes, and continuously improve your skills.' },
              { icon: Target,     color: 'text-yellow-400',    bg: 'bg-yellow-500/15',    title: 'Structured Skill Development',   desc: 'Gradually progress from beginner exercises to advanced engineering challenges.' },
              { icon: Zap,        color: 'text-purple-400',    bg: 'bg-purple-500/15',    title: 'Hands-On Learning',              desc: 'Learn by doing — not by just watching tutorials.' },
              { icon: Shield,     color: 'text-blue-400',      bg: 'bg-blue-500/15',      title: 'Safe Practice Environment',      desc: 'Experiment freely in a sandboxed environment with no consequences for failure.' },
            ].map(({ icon: Icon, color, bg, title, desc }) => (
              <motion.div key={title} variants={fadeUp} className="card-hover p-6">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${bg}`}>
                  <Icon className={color} size={22} />
                </div>
                <h3 className="font-bold text-beige-100 mb-2">
                  <DecryptedText text={title} animateOn="hover" speed={25} />
                </h3>
                <p className="text-beige-400 text-sm leading-relaxed">{desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* -- WHAT YOU'LL DEBUG (Curriculum) ------------------------- */}
      <section id="curriculum" className="relative py-24 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <span className="badge-secondary mb-4 inline-block">Curriculum · Python v1.0</span>
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              <DecryptedText text="What You'll Debug" animateOn="view" speed={30} className="text-beige-100" />
            </h2>
            <p className="text-xl text-beige-400 max-w-2xl mx-auto">
              Every scenario is based on actual bug patterns found in real Python production code.
            </p>
          </div>

          <motion.div
            className="grid grid-cols-2 md:grid-cols-4 gap-4"
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.1 }}
          >
            {[
              { icon: AlertTriangle, title: 'Null References',     desc: 'Handle None safely',       count: '12 scenarios', color: 'text-yellow-400' },
              { icon: Timer,         title: 'Off-By-One Errors',   desc: 'Index & boundary bugs',   count: '8 scenarios',  color: 'text-blue-400'   },
              { icon: Zap,           title: 'Type Mismatches',     desc: 'Coercion & casting',      count: '10 scenarios', color: 'text-purple-400' },
              { icon: Bug,           title: 'Logic Errors',        desc: 'Silent wrong results',    count: '15 scenarios', color: 'text-red-400'    },
              { icon: Cpu,           title: 'Performance Bugs',    desc: 'Inefficient algorithms',  count: '6 scenarios',  color: 'text-orange-400' },
              { icon: Shield,        title: 'Exception Handling',  desc: 'Unhandled error paths',   count: '9 scenarios',  color: 'text-green-400'  },
              { icon: GitBranch,     title: 'Async Bugs',          desc: 'Concurrent code issues',  count: '7 scenarios',  color: 'text-cyan-400'   },
              { icon: Terminal,      title: 'API Failures',        desc: 'HTTP & response bugs',    count: '11 scenarios', color: 'text-pink-400'   },
            ].map(({ icon: Icon, title, desc, count, color }) => (
              <motion.div key={title} variants={fadeUp} className="card-hover p-5 text-center group cursor-default">
                <div className="w-10 h-10 rounded-xl bg-primary-900/50 flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                  <Icon className={color} size={18} />
                </div>
                <h4 className="font-semibold text-beige-100 mb-1 text-sm">
                  <DecryptedText text={title} animateOn="hover" speed={30} />
                </h4>
                <p className="text-beige-500 text-xs mb-2">{desc}</p>
                <span className={`text-xs font-mono ${color} opacity-70`}>{count}</span>
              </motion.div>
            ))}
          </motion.div>

          <div className="text-center mt-10">
            <Link href="/register" className="btn-outline inline-flex items-center gap-2">
              <Sparkles size={16} />
              <DecryptedText text="Explore All Scenarios" animateOn="hover" speed={20} />
            </Link>
          </div>
        </div>
      </section>

      {/* -- PLATFORM PREVIEW --------------------------------------- */}
      <section className="relative py-24 px-4">
        <motion.div
          className="max-w-4xl mx-auto text-center"
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.25 }}
        >
          <span className="badge-primary mb-6 inline-block">Platform</span>
          <h2 className="text-4xl md:text-5xl font-bold mb-6">
            <DecryptedText text="Train Like a Real Engineer" animateOn="view" speed={30} className="text-beige-100" />
          </h2>
          <div className="space-y-4 text-beige-400 text-lg leading-relaxed mb-12 max-w-3xl mx-auto">
            <p>VORTRIQ provides an interactive coding environment where you can practice solving real development problems.</p>
            <p>From debugging errors to optimizing solutions, every challenge is designed to improve your engineering mindset.</p>
          </div>
          <Link href="/register" className="btn-accent inline-flex items-center gap-2 text-lg py-4 px-10">
            <Sparkles size={18} />
            <DecryptedText text="Start Training Today" animateOn="hover" speed={20} />
          </Link>
        </motion.div>
      </section>

      {/* -- WHY VORTRIQ -------------------------------------------- */}
      <section className="relative py-24 px-4 bg-primary-600/10" id="about">
        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div
              variants={fadeLeft}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.2 }}
            >
              <span className="badge-beige mb-6 inline-block">Why Different</span>
              <h2 className="text-4xl md:text-5xl font-bold mb-6 text-beige-100">
                Why{' '}
                <span className="gradient-text">
                  <DecryptedText text="VORTRIQ" animateOn="view" speed={40} />
                </span>
                ?
              </h2>

              <div ref={whyProximityRef} style={{ position: 'relative' }} className="mb-8 cursor-default">
                <VariableProximity
                  label="Tutorials teach syntax. VORTRIQ teaches real engineering competence."
                  className="text-xl text-beige-400 leading-relaxed block"
                  fromFontVariationSettings="'wght' 400, 'opsz' 9"
                  toFontVariationSettings="'wght' 800, 'opsz' 40"
                  containerRef={whyProximityRef as React.RefObject<HTMLElement>}
                  radius={150}
                  falloff="ease"
                />
              </div>

              <div className="space-y-6">
                {[
                  { icon: Cpu,        color: 'bg-primary-500/20 text-primary-300',   title: 'Production-Grade Scenarios',         desc: 'Based on real bugs from actual codebases, not toy examples crafted for tutorials.' },
                  { icon: TrendingUp, color: 'bg-secondary-500/20 text-secondary-300', title: 'Progressive Difficulty',            desc: 'Start easy, grow harder. Scenarios adapt to push you past your comfort zone.' },
                  { icon: Shield,     color: 'bg-secondary-500/20 text-secondary-300', title: 'Safe to Fail Environment',          desc: 'Learn from your mistakes in a sandbox, not in a production incident at 3 AM.' },
                  { icon: Target,     color: 'bg-primary-500/20 text-primary-300',   title: 'Engineer-Focused, Not Gamer-Focused', desc: 'No leaderboards, no streaks. Pure skill-building that translates to your day job.' },
                ].map(({ icon: Icon, color, title, desc }) => (
                  <div key={title} className="flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
                      <Icon size={20} />
                    </div>
                    <div>
                      <h4 className="font-semibold text-beige-100 mb-1">{title}</h4>
                      <p className="text-beige-400 text-sm">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              className="space-y-4"
              variants={fadeRight}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.2 }}
            >
              {/* Traditional Learning */}
              <div className="card border-red-500/20 p-6">
                <h3 className="font-bold text-beige-100 mb-4 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-red-400/60 inline-block" />
                  Traditional Learning
                </h3>
                <ul className="space-y-2">
                  {['Tutorial based learning', 'Passive watching', 'Simple exercises', 'Limited real-world exposure'].map((item) => (
                    <li key={item} className="flex items-start gap-2 text-beige-400 text-sm">
                      <span className="text-red-400 mt-0.5 flex-shrink-0">✗</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              {/* VORTRIQ */}
              <div className="card-glow border-secondary-500/30 p-6 bg-secondary-500/5">
                <h3 className="font-bold gradient-text mb-4 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-secondary-400 inline-block" />
                  VORTRIQ
                </h3>
                <ul className="space-y-2">
                  {['Simulation based learning', 'Active problem solving', 'Real debugging challenges', 'Real engineering skill development'].map((item) => (
                    <li key={item} className="flex items-start gap-2 text-beige-200 text-sm">
                      <span className="text-green-400 mt-0.5 flex-shrink-0">✓</span>
                      {item}
                    </li>
                  ))}
                </ul>
                <Link href="/register" className="btn-accent w-full mt-6 flex items-center justify-center gap-2">
                  <Sparkles size={16} />
                  <DecryptedText text="Start Practicing Now" animateOn="hover" speed={20} />
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* -- CTA ---------------------------------------------------- */}
      <section className="relative py-24 px-4">
        <motion.div
          className="max-w-4xl mx-auto"
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.25 }}
        >
          <div className="card-glow text-center p-14 border-secondary-500/20 relative overflow-hidden">
            <div className="absolute -top-12 -right-12 w-48 h-48 bg-secondary-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-primary-400/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10">
              <div className="badge-secondary mb-6 inline-block">Free to Start</div>
              <h2 className="text-3xl md:text-5xl font-bold mb-4">
                <DecryptedText text="Start Building Real Coding Confidence" animateOn="view" speed={30} className="text-beige-100" />
              </h2>
              <p className="text-xl text-beige-400 mb-10 max-w-2xl mx-auto">
                Join VORTRIQ and train your programming skills through practical challenges designed to make you a better developer.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/register" className="btn-accent text-lg py-4 px-10 inline-flex items-center gap-2">
                  <Sparkles size={20} className="animate-float" />
                  <DecryptedText text="Start Practicing Now" animateOn="hover" speed={20} />
                </Link>
                <Link href="/login" className="btn-outline text-lg py-4 px-10 inline-flex items-center gap-2">
                  <DecryptedText text="Already have an account?" animateOn="hover" speed={18} />
                </Link>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* -- FOOTER ------------------------------------------------- */}
      <footer className="relative bg-primary-900/50 border-t border-beige-200/10 pt-16 pb-8 px-4">
        <div className="max-w-6xl mx-auto">

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 mb-14">

            {/* Brand */}
            <div className="sm:col-span-2 lg:col-span-1">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-secondary-500 rounded-xl" />
                <span className="font-bold text-2xl text-beige-100 tracking-wide">VORTRIQ</span>
              </div>
              <p className="text-beige-400 leading-relaxed text-sm mb-6">
                Real-world capability training for software engineers. Master debugging through
                production-grade simulations, one scenario at a time.
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="badge-primary text-xs">v1.0 Beta</span>
                <span className="badge-secondary text-xs">Python Focus</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-green-500/15 text-green-300 border border-green-500/25">
                  ?? Live
                </span>
              </div>
              {/* Social links */}
              <div className="flex items-center gap-3 mt-5">
                <a
                  href="mailto:support@vortriq.com"
                  aria-label="Email us"
                  className="w-9 h-9 flex items-center justify-center rounded-xl bg-dark-800/60 border border-dark-700/40 text-beige-400 hover:text-secondary-300 hover:border-secondary-500/40 transition-all duration-200 hover:scale-110"
                >
                  <Mail size={15} />
                </a>
                <a
                  href="https://github.com/vortriq"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub"
                  className="w-9 h-9 flex items-center justify-center rounded-xl bg-dark-800/60 border border-dark-700/40 text-beige-400 hover:text-beige-100 hover:border-beige-400/40 transition-all duration-200 hover:scale-110"
                >
                  <Github size={15} />
                </a>
                <a
                  href="https://linkedin.com/company/vortriq"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  className="w-9 h-9 flex items-center justify-center rounded-xl bg-dark-800/60 border border-dark-700/40 text-beige-400 hover:text-blue-400 hover:border-blue-500/40 transition-all duration-200 hover:scale-110"
                >
                  <Linkedin size={15} />
                </a>
              </div>
            </div>

            {/* Platform */}
            <div>
              <h4 className="font-semibold text-beige-200 mb-5 uppercase tracking-widest text-xs">
                Platform
              </h4>
              <ul className="space-y-3">
                {[
                  { href: '#how-it-works', icon: Target,    label: 'How It Works' },
                  { href: '#features',     icon: Code2,     label: 'Features'     },
                  { href: '#curriculum',   icon: BookOpen,  label: 'Curriculum'   },
                  { href: '#about',        icon: BarChart3, label: 'About'        },
                ].map(({ href, icon: Icon, label }) => (
                  <li key={label}>
                    <a href={href} className="nav-link text-sm flex items-center gap-2 group">
                      <Icon size={12} className="text-beige-500 group-hover:text-secondary-400 transition-colors" />
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Account */}
            <div>
              <h4 className="font-semibold text-beige-200 mb-5 uppercase tracking-widest text-xs">
                Account
              </h4>
              <ul className="space-y-3 mb-6">
                <li>
                  <Link href="/register" className="nav-link text-sm font-medium text-secondary-300 hover:text-secondary-200">
                    Get Started Free ?
                  </Link>
                </li>
                <li><Link href="/login"     className="nav-link text-sm">Sign In</Link></li>
                <li><Link href="/dashboard" className="nav-link text-sm">Dashboard</Link></li>
              </ul>
              <div className="p-4 rounded-xl bg-secondary-500/10 border border-secondary-500/20">
                <p className="text-beige-400 text-xs mb-2.5 font-medium">Currently training in:</p>
                <div className="flex flex-wrap gap-1.5">
                  {[['Python', 'yellow'], ['Backend', 'blue'], ['Debugging', 'green'], ['APIs', 'purple']].map(([t, c]) => (
                    <span key={t} className={`text-xs px-2 py-0.5 rounded bg-${c}-500/20 text-${c}-300`}>{t}</span>
                  ))}
                </div>
              </div>
            </div>

            {/* Info */}
            <div>
              <h4 className="font-semibold text-beige-200 mb-5 uppercase tracking-widest text-xs">
                Connect
              </h4>
              <ul className="space-y-3 mb-6">
                <li>
                  <a
                    href="mailto:support@vortriq.com"
                    className="nav-link text-sm flex items-center gap-2.5 group"
                  >
                    <Mail size={14} className="text-secondary-400 group-hover:scale-110 transition-transform" />
                    support@vortriq.com
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/vortriq"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="nav-link text-sm flex items-center gap-2.5 group"
                  >
                    <Github size={14} className="text-beige-400 group-hover:scale-110 transition-transform" />
                    github.com/vortriq
                  </a>
                </li>
                <li>
                  <a
                    href="https://linkedin.com/company/vortriq"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="nav-link text-sm flex items-center gap-2.5 group"
                  >
                    <Linkedin size={14} className="text-blue-400 group-hover:scale-110 transition-transform" />
                    linkedin.com/company/vortriq
                  </a>
                </li>
              </ul>
              <div className="p-4 rounded-xl bg-primary-500/20 border border-beige-200/10">
                <p className="text-beige-300 text-xs font-semibold mb-2">Built with:</p>
                <div className="space-y-1.5 text-xs text-beige-500">
                  <div className="flex items-center gap-2"><span className="text-green-400">?</span> FastAPI + Python</div>
                  <div className="flex items-center gap-2"><span className="text-blue-400">?</span> Next.js + TypeScript</div>
                  <div className="flex items-center gap-2"><span className="text-teal-400">?</span> Tailwind CSS</div>
                  <div className="flex items-center gap-2"><span className="text-purple-400">?</span> SQLAlchemy + JWT</div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom bar */}
          <div className="border-t border-beige-200/10 pt-6 flex flex-col md:flex-row justify-between items-center gap-3">
            <p className="text-beige-500 text-sm">&copy; 2026 VORTRIQ. All rights reserved.</p>
            <div className="flex items-center gap-2 text-beige-600 text-xs">
              <span>Month 2 Milestone</span>
              <span>·</span>
              <span>Code Editor + Python Execution</span>
              <span>·</span>
              <span className="text-secondary-400/70">In Progress</span>
            </div>
            <p className="text-beige-600 text-xs">Built for the next generation of engineers.</p>
          </div>
        </div>
      </footer>

    </main>
  );
}
