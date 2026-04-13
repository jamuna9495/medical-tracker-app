import { useState, useEffect } from 'react';
import { Pill, Eye, Activity, LogOut, Menu, X } from 'lucide-react';
import LoginPage from './components/LoginPage';
import MedicationTracker from './components/MedicationTracker';
import RetinopathyScreening from './components/RetinopathyScreening';
import TBAdherence from './components/TBAdherence';
import { Button } from './components/ui/button';

type Module = 'medication' | 'retinopathy' | 'tb';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [activeModule, setActiveModule] = useState<Module | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const user = localStorage.getItem('currentUser');
    if (user) {
      setCurrentUser(JSON.parse(user));
      setIsAuthenticated(true);
    }
  }, []);

  const handleLogin = (user: any) => {
    setCurrentUser(user);
    setIsAuthenticated(true);
    localStorage.setItem('currentUser', JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setIsAuthenticated(false);
    setActiveModule(null);
    localStorage.removeItem('currentUser');
    setMobileMenuOpen(false);
  };

  if (!isAuthenticated) {
    return <LoginPage onLogin={handleLogin} />;
  }

  const modules = [
    {
      id: 'medication' as Module,
      name: 'Medication Tracker',
      icon: Pill,
      description: 'Track prescriptions and adherence',
      color: 'from-blue-500 to-cyan-500'
    },
    {
      id: 'retinopathy' as Module,
      name: 'DR Screening',
      icon: Eye,
      description: 'Diabetic retinopathy detection',
      color: 'from-purple-500 to-pink-500'
    },
    {
      id: 'tb' as Module,
      name: 'TB Adherence',
      icon: Activity,
      description: 'Treatment monitoring system',
      color: 'from-green-500 to-emerald-500'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-pink-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">M</span>
              </div>
              <div>
                <h1 className="font-bold text-slate-900">MEDXPERIA</h1>
                <p className="text-xs text-slate-500">Healthcare Platform</p>
              </div>
            </div>

            {/* Mobile menu button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="sm:hidden p-2 rounded-lg hover:bg-slate-100"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            {/* Desktop user info */}
            <div className="hidden sm:flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm font-medium text-slate-900">{currentUser?.name}</p>
                <p className="text-xs text-slate-500">{currentUser?.role || 'Patient'}</p>
              </div>
              <Button
                onClick={handleLogout}
                variant="outline"
                size="sm"
                className="gap-2"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </Button>
            </div>
          </div>

          {/* Mobile menu */}
          {mobileMenuOpen && (
            <div className="sm:hidden py-4 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-900">{currentUser?.name}</p>
                  <p className="text-xs text-slate-500">{currentUser?.role || 'Patient'}</p>
                </div>
                <Button
                  onClick={handleLogout}
                  variant="outline"
                  size="sm"
                  className="gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </Button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!activeModule ? (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 mb-2">
                Welcome back, {currentUser?.name?.split(' ')[0]}
              </h2>
              <p className="text-slate-600">
                Select a healthcare module to get started
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {modules.map((module) => {
                const Icon = module.icon;
                return (
                  <button
                    key={module.id}
                    onClick={() => setActiveModule(module.id)}
                    className="group relative bg-white rounded-xl p-6 border border-slate-200 hover:border-slate-300 hover:shadow-lg transition-all text-left"
                  >
                    <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${module.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="font-semibold text-slate-900 mb-1">
                      {module.name}
                    </h3>
                    <p className="text-sm text-slate-600">
                      {module.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div>
            <Button
              onClick={() => setActiveModule(null)}
              variant="ghost"
              className="mb-6 gap-2"
            >
              ← Back to Dashboard
            </Button>

            {activeModule === 'medication' && <MedicationTracker user={currentUser} />}
            {activeModule === 'retinopathy' && <RetinopathyScreening user={currentUser} />}
            {activeModule === 'tb' && <TBAdherence user={currentUser} />}
          </div>
        )}
      </main>
    </div>
  );
}
