import { Handoff } from './components/Handoff';
import { Home } from './components/Home';
import { ProfileSetup } from './components/ProfileSetup';
import { Results } from './components/Results';
import { Session } from './components/Session';
import { SessionIntro } from './components/SessionIntro';
import { Settings } from './components/Settings';
import { Welcome } from './components/Welcome';
import { useAppStore } from './store/useAppStore';

export default function App() {
  const screen = useAppStore((s) => s.screen);

  switch (screen) {
    case 'welcome':
      return <Welcome />;
    case 'profile':
      return <ProfileSetup />;
    case 'home':
      return <Home />;
    case 'sessionIntro':
      return <SessionIntro />;
    case 'session':
      return <Session />;
    case 'handoff':
      return <Handoff />;
    case 'results':
      return <Results />;
    case 'settings':
      return <Settings />;
  }
}
