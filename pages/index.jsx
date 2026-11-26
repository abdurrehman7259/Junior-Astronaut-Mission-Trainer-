import dynamic from 'next/dynamic';
import { LoadingScreen } from '../src/ui/screens/LoadingScreen.jsx';

// The game runs entirely in the browser (it reads the saved mission from localStorage on start), exactly as
// before, so it is loaded on the client only. The #root wrapper keeps the existing layout styles.
// The loading screen is part of the pre-rendered HTML, so players see it at once instead of a blank page
// while the scripts download.
const App = dynamic(() => import('../src/app/App.jsx').then((mod) => mod.App), {
  ssr: false,
  loading: () => (
    <main className="container app-main">
      <LoadingScreen />
    </main>
  ),
});

export default function Home() {
  return (
    <div id="root">
      <App />
    </div>
  );
}
