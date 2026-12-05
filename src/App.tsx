import { useState } from 'react';
import { AIChirkutModal } from './components/AIChirkutModal';
import { AISettingsModal } from './components/AISettingsModal';
import { MicroLoanModal } from './components/retailer/MicroLoanModal';
import { ToastContainer } from './components/Toast';
import { TopNav } from './components/TopNav';
import { RetailerView } from './components/retailer/RetailerView';
import { WholesalerView } from './components/wholesaler/WholesalerView';
import { SohojPaikariProvider, useSohojPaikari } from './context/SohojPaikariContext';

function MainShell() {
  const { state, toasts, dismissToast } = useSohojPaikari();
  const [isChirkutOpen, setIsChirkutOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMicroLoanOpen, setIsMicroLoanOpen] = useState(false);

  return (
    <div className="min-h-screen text-[#1D1D1F]">
      <TopNav
        onOpenAIChirkut={() => setIsChirkutOpen(true)}
        onOpenAISettings={() => setIsSettingsOpen(true)}
      />

      <main className="mx-auto max-w-[1180px] px-6 py-8">
        <div key={state.activeRole} className="animate-apple-enter">
          {state.activeRole === 'wholesaler' ? (
            <WholesalerView onOpenAISettings={() => setIsSettingsOpen(true)} />
          ) : (
            <RetailerView onOpenMicroLoan={() => setIsMicroLoanOpen(true)} />
          )}
        </div>
      </main>

      <AIChirkutModal
        isOpen={isChirkutOpen}
        onClose={() => setIsChirkutOpen(false)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <AISettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

      <MicroLoanModal
        isOpen={isMicroLoanOpen}
        onClose={() => setIsMicroLoanOpen(false)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export function App() {
  return (
    <SohojPaikariProvider>
      <MainShell />
    </SohojPaikariProvider>
  );
}

export default App;
