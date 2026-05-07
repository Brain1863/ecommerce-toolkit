import { CompanyList } from './components/CompanyList';
import { CompanyDetail } from './components/CompanyDetail';
import { useAppStore } from './store';
import './App.css';

function App() {
  const { error } = useAppStore();

  return (
    <div className="app">
      <header className="app-header">
        <h1>Enterprise Research</h1>
        <span className="subtitle">企业研究自动化助手</span>
      </header>

      {error && (
        <div className="error-banner">
          {error}
          <button onClick={() => useAppStore.getState().setError(null)}>×</button>
        </div>
      )}

      <main className="app-main">
        <aside className="sidebar">
          <CompanyList />
        </aside>
        <section className="content">
          <CompanyDetail />
        </section>
      </main>
    </div>
  );
}

export default App;
