import { ReleaseProvider } from './context/ReleaseContext';
import { ArchitectureDiagram } from './components/ArchitectureDiagram';
import { CapabilitiesGrid } from './components/CapabilitiesGrid';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { InteractivePlayground } from './components/InteractivePlayground';
import { MetricsAndTradeoffs } from './components/MetricsAndTradeoffs';
import { Navbar } from './components/Navbar';
import { QuickStartAndDocs } from './components/QuickStartAndDocs';

export function App() {
  return (
    <ReleaseProvider>
      <div className="min-h-screen bg-[#0b0d12] text-[#f7f7f2]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-[#f5b942] focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:font-semibold focus:text-[#0b0d12]"
        >
          Skip to main content
        </a>

        <Navbar />

        <main id="main-content">
          <Hero />
          <CapabilitiesGrid />
          <InteractivePlayground />
          <ArchitectureDiagram />
          <MetricsAndTradeoffs />
          <QuickStartAndDocs />
        </main>

        <Footer />
      </div>
    </ReleaseProvider>
  );
}

export default App;
