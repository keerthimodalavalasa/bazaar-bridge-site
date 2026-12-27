import {useEffect, useState} from 'react';
import {App} from './App';
import {Landing} from './Landing';

const isDemo = () => window.location.hash === '#demo';

/** The chat for #demo, and the landing page for everything else */
export function Root() {
  const [showsDemo, setShowsDemo] = useState(isDemo);
  // A browser allows sound only after a tap, so the first line is spoken only when she came from the landing page
  const [cameFromLanding, setCameFromLanding] = useState(false);

  useEffect(() => {
    const onHashChange = () => {
      setShowsDemo(isDemo());
      setCameFromLanding(true);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [showsDemo]);

  return showsDemo ? <App speaksFirst={cameFromLanding} /> : <Landing />;
}
