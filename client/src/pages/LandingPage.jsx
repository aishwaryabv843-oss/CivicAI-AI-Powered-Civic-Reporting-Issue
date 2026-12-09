import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Camera, ScanSearch, MapPin, Send, CheckCircle2, ArrowRight } from 'lucide-react';

const STEPS = [
  { icon: Camera, title: 'Capture', desc: 'Photograph the civic issue right where you see it.' },
  { icon: ScanSearch, title: 'AI Detect', desc: 'Gemini identifies the issue, severity and priority.' },
  { icon: MapPin, title: 'Locate', desc: 'GPS pinpoints the exact ward and constituency.' },
  { icon: Send, title: 'Route', desc: 'The right department and officer are notified instantly.' },
  { icon: CheckCircle2, title: 'Resolve', desc: 'Track progress live until it is fixed.' },
];

export default function LandingPage() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-paper-300">
        <div className="max-w-7xl mx-auto px-6 py-24 sm:py-32 text-center">
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="font-display text-5xl sm:text-6xl font-semibold text-ink-950 tracking-tight"
          >
            Report. Route. Resolve.
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-5 text-lg text-ink-500 max-w-xl mx-auto"
          >
            AI-powered civic issue reporting that connects citizens with the right authority — from photo to fix.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-8 flex items-center justify-center gap-3"
          >
            <Link to="/report" className="bg-marigold-500 hover:bg-marigold-400 text-ink-950 font-medium px-6 py-3 rounded-md flex items-center gap-2">
              Report an Issue <ArrowRight size={16} />
            </Link>
            <Link to="/login" className="border border-ink-300 text-ink-800 hover:bg-paper-200 font-medium px-6 py-3 rounded-md">
              View Complaints
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Pipeline */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <h2 className="font-display text-2xl text-center text-ink-900 mb-2">How it works</h2>
        <p className="text-center text-ink-500 mb-12">One pipeline, five steps, fully automated.</p>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-6">
          {STEPS.map((s, i) => (
            <motion.div
              key={s.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="text-center"
            >
              <div className="mx-auto w-14 h-14 rounded-full bg-ink-900 text-marigold-400 flex items-center justify-center mb-4">
                <s.icon size={24} />
              </div>
              <p className="font-medium text-ink-900">{s.title}</p>
              <p className="text-sm text-ink-500 mt-1">{s.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-ink-950 text-paper-50">
        <div className="max-w-7xl mx-auto px-6 py-16">
          <h2 className="font-display text-2xl text-center text-marigold-400 mb-2">How It Works</h2>
          <p className="text-center text-ink-300 mb-12">Four steps from photo to fix — fully automated.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { emoji: '📸', title: 'Report with Photo', desc: 'Capture or upload a photo of the civic issue directly from your phone.' },
              { emoji: '🤖', title: 'AI-Powered Analysis', desc: 'Gemini AI classifies severity and routes the complaint to the right department.' },
              { emoji: '📍', title: 'Smart GPS Routing', desc: 'Your location pins the issue to the right ward and constituency automatically.' },
              { emoji: '📊', title: 'Real-time Tracking', desc: 'Follow your complaint from submission to resolution with live status updates.' },
            ].map(({ emoji, title, desc }) => (
              <div key={title} className="bg-ink-900 rounded-xl p-6 text-center">
                <p className="text-4xl mb-4">{emoji}</p>
                <p className="font-semibold text-paper-50 mb-2">{title}</p>
                <p className="text-sm text-ink-300">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-3xl mx-auto px-6 py-24 text-center">
        <h2 className="font-display text-3xl text-ink-900 mb-3">See a civic issue near you?</h2>
        <p className="text-ink-500 mb-8">It takes less than a minute to report — and route it to the people who can fix it.</p>
        <Link to="/report" className="bg-ink-900 text-paper-50 hover:bg-ink-800 font-medium px-8 py-3 rounded-md inline-flex items-center gap-2">
          Report an Issue <ArrowRight size={16} />
        </Link>
      </section>
    </div>
  );
}
