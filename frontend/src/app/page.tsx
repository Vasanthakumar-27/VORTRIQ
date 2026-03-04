import Link from 'next/link';
import { Code2, Bug, Timer, TrendingUp, ChevronRight, Sparkles, Zap, Shield, Cpu } from 'lucide-react';

export default function Home() {
  return (
    <main className="min-h-screen bg-dark-950 bg-grid overflow-hidden">
      {/* Animated Background Orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="orb-primary w-96 h-96 -top-48 -left-48 animate-pulse-glow" />
        <div className="orb-secondary w-80 h-80 top-1/3 -right-40 animate-pulse-glow animation-delay-200" />
        <div className="orb-accent w-72 h-72 bottom-20 left-1/4 animate-pulse-glow animation-delay-400" />
        <div className="orb-beige w-64 h-64 top-1/2 left-1/2 animate-pulse-glow animation-delay-300" />
      </div>

      {/* Navigation */}
      <nav className="glass fixed w-full z-50 border-b border-dark-700/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-xl animate-glow-pulse" />
                <div className="absolute inset-0 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-xl blur-lg opacity-50" />
              </div>
              <span className="text-2xl font-bold gradient-text">VORTRIQ</span>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/login" className="btn-ghost">
                Sign In
              </Link>
              <Link href="/register" className="btn-primary flex items-center gap-2">
                <Sparkles size={18} />
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-24 px-4">
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-500/10 border border-primary-500/20 mb-8 animate-fade-in">
            <Zap className="text-primary-400" size={16} />
            <span className="text-sm text-primary-300 font-medium">Real-World Engineering Training Platform</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-bold mb-8 animate-fade-in animation-delay-100">
            <span className="gradient-text">Debug Like a Pro.</span>
            <br />
            <span className="text-dark-100">Train Like It&apos;s Real.</span>
          </h1>
          
          <p className="text-xl md:text-2xl text-dark-400 mb-10 max-w-3xl mx-auto leading-relaxed animate-fade-in animation-delay-200">
            VORTRIQ bridges the gap between tutorials and production. 
            Master debugging through <span className="text-dark-200">progressive simulations</span> that prepare you for real challenges.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-in animation-delay-300">
            <Link href="/register" className="btn-primary text-lg py-4 px-8 flex items-center justify-center gap-2 group">
              Start Training 
              <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link href="#features" className="btn-outline text-lg py-4 px-8">
              Explore Features
            </Link>
          </div>

          {/* Hero Visual */}
          <div className="mt-20 relative animate-fade-in animation-delay-400">
            <div className="card-glow max-w-4xl mx-auto p-8 border-primary-500/20">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-3 h-3 rounded-full bg-red-500/80" />
                <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
                <div className="w-3 h-3 rounded-full bg-green-500/80" />
                <span className="ml-4 text-dark-500 text-sm font-mono">debug_challenge.py</span>
              </div>
              <pre className="text-left font-mono text-sm md:text-base overflow-x-auto">
                <code className="text-dark-300">
                  <span className="text-secondary-400">def</span> <span className="text-primary-400">calculate_average</span>(numbers):
                  {'\n'}    <span className="text-dark-500"># Find the bug and fix it</span>
                  {'\n'}    total = <span className="text-primary-300">0</span>
                  {'\n'}    <span className="text-secondary-400">for</span> num <span className="text-secondary-400">in</span> numbers:
                  {'\n'}        total += num
                  {'\n'}    <span className="text-secondary-400">return</span> total / <span className="text-red-400 animate-pulse">len</span>(numbers)  <span className="text-red-400"># ← Bug here!</span>
                </code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="relative py-24 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-6">
              <span className="text-dark-100">Three Modes.</span>{' '}
              <span className="gradient-text-static">One Goal.</span>
            </h2>
            <p className="text-xl text-dark-400 max-w-2xl mx-auto">
              Progressive training that takes you from beginner to production-ready engineer.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Learning Mode */}
            <div className="group card-hover cursor-pointer">
              <div className="icon-primary mb-6">
                <Code2 size={28} />
              </div>
              <div className="badge-primary mb-4">Guided</div>
              <h3 className="text-2xl font-bold mb-3 text-dark-100 group-hover:text-primary-400 transition-colors">
                Learning Mode
              </h3>
              <p className="text-dark-400 leading-relaxed">
                Step-by-step explanations with interactive examples. Perfect for building foundational debugging concepts.
              </p>
              <div className="mt-6 flex items-center text-primary-400 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                Start Learning <ChevronRight size={18} className="ml-1" />
              </div>
            </div>

            {/* Practice Mode */}
            <div className="group card-hover cursor-pointer border-secondary-500/20">
              <div className="icon-secondary mb-6">
                <Bug size={28} />
              </div>
              <div className="badge-secondary mb-4">Hands-On</div>
              <h3 className="text-2xl font-bold mb-3 text-dark-100 group-hover:text-secondary-400 transition-colors">
                Practice Mode
              </h3>
              <p className="text-dark-400 leading-relaxed">
                Real bugs from production codebases. No hand-holding—just you and the code. Build practical problem-solving skills.
              </p>
              <div className="mt-6 flex items-center text-secondary-400 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                Start Practicing <ChevronRight size={18} className="ml-1" />
              </div>
            </div>

            {/* Challenge Mode */}
            <div className="group card-hover cursor-pointer border-accent-400/20">
              <div className="icon-accent mb-6">
                <Timer size={28} />
              </div>
              <div className="badge-accent mb-4">Timed</div>
              <h3 className="text-2xl font-bold mb-3 text-dark-100 group-hover:text-accent-400 transition-colors">
                Challenge Mode
              </h3>
              <p className="text-dark-400 leading-relaxed">
                Timed simulations under pressure. Prepare for real job interviews and on-call debugging scenarios.
              </p>
              <div className="mt-6 flex items-center text-accent-400 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                Take Challenge <ChevronRight size={18} className="ml-1" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why VORTRIQ Section */}
      <section className="relative py-24 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-4xl md:text-5xl font-bold mb-6 text-dark-100">
                Why <span className="gradient-text-static">VORTRIQ</span>?
              </h2>
              <p className="text-xl text-dark-400 mb-8 leading-relaxed">
                Tutorials teach syntax. VORTRIQ teaches <span className="text-dark-200">real engineering competence</span>.
              </p>
              
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-primary-500/20 flex items-center justify-center flex-shrink-0">
                    <Cpu className="text-primary-400" size={20} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-dark-100 mb-1">Production-Grade Scenarios</h4>
                    <p className="text-dark-400">Based on real bugs from actual codebases, not toy examples.</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-secondary-500/20 flex items-center justify-center flex-shrink-0">
                    <TrendingUp className="text-secondary-400" size={20} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-dark-100 mb-1">Progressive Difficulty</h4>
                    <p className="text-dark-400">Start easy, grow harder. We adapt to your skill level.</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-accent-400/20 flex items-center justify-center flex-shrink-0">
                    <Shield className="text-accent-400" size={20} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-dark-100 mb-1">Safe to Fail</h4>
                    <p className="text-dark-400">Learn from mistakes in a sandbox, not production.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="card bg-gradient-to-br from-dark-900 to-dark-800 border-dark-700/50 p-8">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-14 h-14 bg-gradient-to-br from-primary-500/20 to-secondary-500/20 rounded-2xl flex items-center justify-center">
                  <TrendingUp className="text-primary-400" size={28} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-dark-100">Track Your Growth</h3>
                  <p className="text-dark-400">Detailed performance analytics</p>
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-6">
                <div className="text-center p-4 rounded-xl bg-dark-900/50">
                  <div className="stat-value gradient-text-static">3</div>
                  <div className="stat-label mt-1">Training Modes</div>
                </div>
                <div className="text-center p-4 rounded-xl bg-dark-900/50">
                  <div className="stat-value gradient-text-static">Python</div>
                  <div className="stat-label mt-1">Focus Language</div>
                </div>
                <div className="text-center p-4 rounded-xl bg-dark-900/50">
                  <div className="stat-value gradient-text-static">100%</div>
                  <div className="stat-label mt-1">Real Scenarios</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative py-24 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="card-glow text-center p-12 border-primary-500/20">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-dark-100">
              Ready to level up?
            </h2>
            <p className="text-xl text-dark-400 mb-8">
              Join engineers who are building real debugging skills.
            </p>
            <Link href="/register" className="btn-primary text-lg py-4 px-10 inline-flex items-center gap-2">
              <Sparkles size={20} />
              Start Free Training
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="glass border-t border-dark-700/30 py-8 px-4">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-lg" />
            <span className="font-bold text-dark-200">VORTRIQ</span>
          </div>
          <p className="text-dark-500 text-sm">
            &copy; 2026 VORTRIQ. Building real engineering competence.
          </p>
        </div>
      </footer>
    </main>
  );
}
