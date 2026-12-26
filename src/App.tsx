import React, { useState, useEffect, useRef } from 'react';
import { initialTables } from './data/initialTemplates';
import { DatabaseTable, DatabaseRecord, FieldDefinition } from './types/database';
import { Language, translations } from './i18n/translations';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { FeaturesGrid } from './components/FeaturesGrid';
import { TemplatesShowcase } from './components/TemplatesShowcase';
import { DatabaseStudio } from './components/DatabaseStudio';
import { IntegrationsSection } from './components/IntegrationsSection';
import { ComparisonSection } from './components/ComparisonSection';
import { MobileAppSection } from './components/MobileAppSection';
import { Footer } from './components/Footer';
import { MagicAIAgentModal } from './components/MagicAIAgentModal';
import { IPShieldConsole } from './components/IPShieldConsole';
import { SeoOptimizerModal } from './components/SeoOptimizerModal';
import { PWAInstallModal } from './components/PWAInstallModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { WorkspaceBackup, PREVIOUS_TABLES_KEY } from './components/WorkspaceBackup';

const TABLES_STORAGE_KEY = 'jadoo-studio-tables-v1';

function loadStudioTables(): { tables: DatabaseTable[]; writable: boolean } {
  try {
    const saved = window.localStorage.getItem(TABLES_STORAGE_KEY);
    if (saved === null) return { tables: initialTables, writable: true };
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed) || parsed.length === 0 ||
      !parsed.every(table => table && typeof table.id === 'string' &&
        Array.isArray(table.fields) && Array.isArray(table.records))) {
      return { tables: initialTables, writable: false };
    }
    return { tables: parsed as DatabaseTable[], writable: true };
  } catch {
    return { tables: initialTables, writable: false };
  }
}

export default function App() {
  const [currentLang, setCurrentLang] = useState<Language>('ku');
  const [initialStudio] = useState(loadStudioTables);
  const [tables, setTables] = useState<DatabaseTable[]>(initialStudio.tables);
  const [storageError, setStorageError] = useState(!initialStudio.writable);

  const lastSaved = useRef<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [storageReady] = useState(() => {
    try {
      lastSaved.current = window.localStorage.getItem(TABLES_STORAGE_KEY);
      return true;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea !== window.localStorage) return;
      if ((event.key === TABLES_STORAGE_KEY || event.key === null) &&
          event.newValue !== lastSaved.current) setConflict(true);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (!initialStudio.writable || !storageReady || conflict) return;
    try {
      const next = JSON.stringify(tables);
      const previous = window.localStorage.getItem(TABLES_STORAGE_KEY);
      if (previous !== lastSaved.current) {
        setConflict(true);
        return;
      }
      if (previous !== next) {
        if (previous) {
          try { window.localStorage.setItem(PREVIOUS_TABLES_KEY, previous); }
          catch { /* Keep the current save. */ }
        }
        window.localStorage.setItem(TABLES_STORAGE_KEY, next);
        lastSaved.current = next;
      }
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [tables, initialStudio, storageReady, conflict]);

  const resolveStorageConflict = (useSaved: boolean) => {
    try {
      const raw = window.localStorage.getItem(TABLES_STORAGE_KEY);
      if (useSaved) {
        if (raw === null) { setStorageError(true); return; }
        const saved = loadStudioTables();
        if (!saved.writable) { setStorageError(true); return; }
        lastSaved.current = raw;
        setTables(saved.tables);
        setActiveTableId(saved.tables[0].id);
      } else {
        lastSaved.current = raw;
      }
      setStorageError(false);
      setConflict(false);
    } catch {
      setStorageError(true);
    }
  };
  const [activeTableId, setActiveTableId] = useState<string>('tbl-erp');
  const [studioInitialView, setStudioInitialView] = useState<'sheet' | 'gantt' | 'pivot' | 'approvals' | 'audit'>('sheet');

  // Modals state
  const [isAiAgentOpen, setIsAiAgentOpen] = useState(false);
  const [isIpShieldOpen, setIsIpShieldOpen] = useState(false);
  const [isSeoModalOpen, setIsSeoModalOpen] = useState(false);
  const [isInstallOpen, setIsInstallOpen] = useState(false);

  // Sync document direction and lang attribute
  useEffect(() => {
    document.documentElement.lang = currentLang;
    document.documentElement.dir = currentLang === 'en' ? 'ltr' : 'rtl';
    
    // Update document title dynamically
    const t = translations[currentLang];
    document.title = `${t.brandName} - ${t.heroHeadline}`;
  }, [currentLang]);

  // Jump to Studio
  const handleOpenStudio = () => {
    const el = document.getElementById('studio-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Switch table records
  const handleUpdateTableRecords = (tableId: string, records: DatabaseRecord[]) => {
    setTables(prev => prev.map(tbl => tbl.id === tableId ? { ...tbl, records } : tbl));
  };

  // Add column
  const handleAddTableColumn = (tableId: string, field: FieldDefinition) => {
    setTables(prev => prev.map(tbl => {
      if (tbl.id !== tableId) return tbl;
      return {
        ...tbl,
        fields: [...tbl.fields, field],
      };
    }));
  };

  // Add custom table (e.g. from AI Agent)
  const handleAddCustomTable = (newTable: DatabaseTable) => {
    setTables(prev => [newTable, ...prev]);
    setActiveTableId(newTable.id);
    handleOpenStudio();
  };

  const currentTable = tables.find(t => t.id === activeTableId) || tables[0];

  return (
    <div className={`min-h-screen bg-slate-950 text-slate-100 ${currentLang === 'en' ? 'font-sans' : 'font-kurdish'}`}>
      
      {/* Top Sticky Navbar */}
      <Navbar
        currentLang={currentLang}
        onLanguageChange={setCurrentLang}
        onOpenStudio={handleOpenStudio}
        onOpenAiAgent={() => setIsAiAgentOpen(true)}
        onOpenIpShield={() => setIsIpShieldOpen(true)}
        onOpenSeo={() => setIsSeoModalOpen(true)}
        onOpenInstall={() => setIsInstallOpen(true)}
      />

      {conflict && (
        <div role="alert" className="mx-auto max-w-4xl rounded-xl border border-amber-500 p-4 text-amber-100">
          <p>{currentLang === 'ku' ? 'خشتەکان لە پەڕەیەکی تردا گۆڕاون. پێش بەردەوامبوون کۆپیی ئەم پەڕەیە دابەزێنە.' : currentLang === 'ar' ? 'تغيرت الجداول في صفحة أخرى. نزّل نسخة من هذه الصفحة قبل المتابعة.' : 'Tables changed in another tab. Download a copy of this page before continuing.'}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" className="rounded bg-slate-700 px-3 py-2" onClick={() => resolveStorageConflict(true)}>
              {currentLang === 'ku' ? 'هێنانی کۆپیی هەڵگیراو' : currentLang === 'ar' ? 'تحميل النسخة المحفوظة' : 'Load saved copy'}
            </button>
            <button type="button" className="rounded bg-amber-700 px-3 py-2" onClick={() => resolveStorageConflict(false)}>
              {currentLang === 'ku' ? 'هەڵگرتنی ئەم پەڕەیە' : currentLang === 'ar' ? 'حفظ هذه الصفحة' : 'Keep this page'}
            </button>
          </div>
        </div>
      )}

      {storageError && (
        <div role="alert" className="mx-auto max-w-4xl p-3 text-amber-200">
          {currentLang === 'ku'
            ? 'هەڵگرتنی خشتەکان لەم وێبگەڕە سەرکەوتوو نەبوو. پێش داخستنی پەڕەکە داتاکەت هەناردە بکە.'
            : currentLang === 'ar'
              ? 'تعذر حفظ الجداول في هذا المتصفح. صدّر بياناتك قبل إغلاق الصفحة.'
              : 'Tables could not be saved in this browser. Export your data before closing the page.'}
        </div>
      )}

      <main>
        {/* Hero Section with interactive preview */}
        <HeroSection
          currentLang={currentLang}
          onOpenStudio={handleOpenStudio}
          onOpenAiAgent={() => setIsAiAgentOpen(true)}
          onOpenIpShield={() => setIsIpShieldOpen(true)}
        />

        {/* 8 Core Features Grid */}
        <FeaturesGrid
          currentLang={currentLang}
          onOpenStudio={handleOpenStudio}
          onOpenAiAgent={() => setIsAiAgentOpen(true)}
          onOpenIpShield={() => setIsIpShieldOpen(true)}
          onOpenSeo={() => setIsSeoModalOpen(true)}
          onSelectStudioView={(view) => {
            setStudioInitialView(view);
            handleOpenStudio();
          }}
        />

        {/* 4 Pre-built Business Templates */}
        <TemplatesShowcase
          currentLang={currentLang}
          onSelectTable={(tableId) => {
            setActiveTableId(tableId);
            handleOpenStudio();
          }}
          onOpenStudio={handleOpenStudio}
        />

        <WorkspaceBackup tables={tables} lang={currentLang} onRestore={restored => {
          setTables(restored);
          setActiveTableId(restored[0].id);
          setStudioInitialView('sheet');
        }} />

        {/* Live Interactive Database Studio (Grid, Gantt, Pivot, Approvals) */}
        <DatabaseStudio
          key={`${activeTableId}-${studioInitialView}`}
          currentLang={currentLang}
          tables={tables}
          activeTableId={activeTableId}
          onSelectTable={setActiveTableId}
          onUpdateTableRecords={handleUpdateTableRecords}
          onAddTableColumn={handleAddTableColumn}
          onOpenAiAgent={() => setIsAiAgentOpen(true)}
          onOpenIpShield={() => setIsIpShieldOpen(true)}
          initialView={studioInitialView}
        />

        {/* Integrations: Google Workspace, Outlook, Zapier, Make, n8n */}
        <IntegrationsSection currentLang={currentLang} />

        {/* Comparison: Why Magic? vs Salesforce, Excel, Legacy ERP */}
        <ComparisonSection
          currentLang={currentLang}
          onOpenStudio={handleOpenStudio}
        />

        {/* Mobile Apps Showcase: iOS & Android */}
        <MobileAppSection
          currentLang={currentLang}
          onOpenStudio={handleOpenStudio}
          onOpenInstall={() => setIsInstallOpen(true)}
        />
      </main>

      {/* Footer */}
      <Footer
        currentLang={currentLang}
        onOpenStudio={handleOpenStudio}
        onOpenAiAgent={() => setIsAiAgentOpen(true)}
        onOpenIpShield={() => setIsIpShieldOpen(true)}
        onOpenSeo={() => setIsSeoModalOpen(true)}
      />

      {/* Modals */}
      <MagicAIAgentModal
        currentLang={currentLang}
        isOpen={isAiAgentOpen}
        onClose={() => setIsAiAgentOpen(false)}
        currentTable={currentTable}
        onAddCustomTable={handleAddCustomTable}
      />

      <IPShieldConsole
        currentLang={currentLang}
        isOpen={isIpShieldOpen}
        onClose={() => setIsIpShieldOpen(false)}
      />

      <SeoOptimizerModal
        currentLang={currentLang}
        isOpen={isSeoModalOpen}
        onClose={() => setIsSeoModalOpen(false)}
      />

      <PWAInstallModal
        currentLang={currentLang}
        isOpen={isInstallOpen}
        onClose={() => setIsInstallOpen(false)}
      />

      <OfflineIndicator currentLang={currentLang} />

    </div>
  );
}
