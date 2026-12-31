// about.jsx: type your own words between the <p> tags
export default function About({ onBack }) {
  return (
    <div className="fixed inset-0 z-20 overflow-y-auto p-4 text-white bg-gradient-to-br from-slate-950 via-indigo-950 to-teal-950" style={{ touchAction: 'pan-y' }}>
      <button onClick={onBack} className="rounded-2xl border border-white/20 bg-white/10 backdrop-blur-xl px-4 py-2">Back</button>
      <div className="mt-4 rounded-2xl border border-white/20 bg-white/10 backdrop-blur-xl p-4">
        <h1 className="text-2xl font-bold">About this app</h1>
        <p className="mt-3">Write what the app is about here.</p>
      </div>
    </div>
  );
}
