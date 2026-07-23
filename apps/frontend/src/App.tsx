import { Router } from './router';
import { useApplyAccent } from './hooks/useApplyAccent';

function App() {
  useApplyAccent();
  return <Router />;
}

export default App;
