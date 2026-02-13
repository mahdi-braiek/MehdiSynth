import { Link } from 'react-router-dom';
import { GraduationCap, Mail, Twitter, Linkedin, Github } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="col-span-1 md:col-span-1">
            <Link to="/" className="flex items-center gap-2 mb-4 group">
              <div className="w-10 h-10 bg-gradient-to-br from-teal-600 to-cyan-600 rounded-xl flex items-center justify-center shadow-lg shadow-teal-500/20 group-hover:shadow-teal-500/40 transition-shadow">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold text-white">MehdiSynth</span>
            </Link>
            <p className="text-sm text-slate-400 mb-4">
              Plateforme intelligente de résumé de cours et génération de QCM pour une éducation plus efficace.
            </p>
            <div className="flex gap-4">
              <a href="#" className="hover:text-teal-400 transition-colors">
                <Twitter className="w-5 h-5" />
              </a>
              <a href="#" className="hover:text-teal-400 transition-colors">
                <Linkedin className="w-5 h-5" />
              </a>
              <a href="#" className="hover:text-teal-400 transition-colors">
                <Github className="w-5 h-5" />
              </a>
              <a href="#" className="hover:text-teal-400 transition-colors">
                <Mail className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* Product */}
          <div>
            <h3 className="text-white font-semibold mb-4">Produit</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/" className="hover:text-teal-400 transition-colors">
                  Fonctionnalités
                </Link>
              </li>
              <li>
                <Link to="/" className="hover:text-teal-400 transition-colors">
                  Tarification
                </Link>
              </li>
              <li>
                <Link to="/" className="hover:text-teal-400 transition-colors">
                  API
                </Link>
              </li>
              <li>
                <Link to="/" className="hover:text-teal-400 transition-colors">
                  Intégrations
                </Link>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h3 className="text-white font-semibold mb-4">Ressources</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/" className="hover:text-teal-400 transition-colors">
                  Documentation
                </Link>
              </li>
              <li>
                <Link to="/" className="hover:text-teal-400 transition-colors">
                  Tutoriels
                </Link>
              </li>
              <li>
                <Link to="/" className="hover:text-teal-400 transition-colors">
                  Blog
                </Link>
              </li>
              <li>
                <Link to="/" className="hover:text-teal-400 transition-colors">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="text-white font-semibold mb-4">Légal</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/" className="hover:text-teal-400 transition-colors">
                  Confidentialité
                </Link>
              </li>
              <li>
                <Link to="/" className="hover:text-teal-400 transition-colors">
                  Conditions d'utilisation
                </Link>
              </li>
              <li>
                <Link to="/" className="hover:text-teal-400 transition-colors">
                  Cookies
                </Link>
              </li>
              <li>
                <Link to="/" className="hover:text-teal-400 transition-colors">
                  Mentions légales
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-12 pt-8 text-center text-sm text-slate-500">
          <p>&copy; {new Date().getFullYear()} MehdiSynth. Tous droits réservés.</p>
        </div>
      </div>
    </footer>
  );
}

