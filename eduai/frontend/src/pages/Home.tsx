import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div className="text-center">
      <h1 className="text-4xl md:text-5xl font-bold mb-4">Apprends plus vite avec l'IA</h1>
      <p className="text-lg text-gray-600 mb-8">Pose des questions, reçois des résumés et découvre des ressources pertinentes.</p>
      <div className="flex gap-3 justify-center">
        <Link to="/register" className="px-5 py-3 rounded bg-blue-600 text-white">S'inscrire</Link>
        <Link to="/login" className="px-5 py-3 rounded border border-blue-600 text-blue-600">Connexion</Link>
      </div>

      <section className="mt-16 grid md:grid-cols-3 gap-6 text-left">
        <Feature title="Réponses IA" desc="Obtiens des explications claires et des exemples concrets." />
        <Feature title="Résumés de cours" desc="Génère des synthèses et des points clés automatiquement." />
        <Feature title="Ressources" desc="Recommandations de vidéos et d'articles pertinents." />
      </section>
    </div>
  );
}

function Feature({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="p-6 border rounded-lg bg-white shadow-sm">
      <h3 className="font-semibold mb-2">{title}</h3>
      <p className="text-sm text-gray-600">{desc}</p>
    </div>
  );
}