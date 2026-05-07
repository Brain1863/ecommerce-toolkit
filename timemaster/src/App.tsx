import { useNoteStore } from './store/noteStore';
import Sidebar from './components/Sidebar/Sidebar';
import NoteList from './components/NoteList/NoteList';
import CreateNote from './components/CreateNote/CreateNote';
import NoteDetail from './components/NoteDetail/NoteDetail';
import Settings from './components/Settings/Settings';
import './App.css';

function App() {
  const { viewMode } = useNoteStore();

  const renderMainContent = () => {
    switch (viewMode) {
      case 'list':
        return <NoteList />;
      case 'create':
        return <CreateNote />;
      case 'detail':
        return <NoteDetail />;
      case 'settings':
        return <Settings />;
      default:
        return <NoteList />;
    }
  };

  return (
    <div className="app">
      <Sidebar />
      <main className="main-content">
        {renderMainContent()}
      </main>
    </div>
  );
}

export default App;
