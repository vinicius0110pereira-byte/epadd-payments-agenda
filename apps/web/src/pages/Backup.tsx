import { useState, useRef, useEffect } from 'react';
import {
  exportAllData,
  exportPaymentsCSV,
  importData,
  type ImportMode,
  type ExportData,
} from '@/lib/db';
import { isTauri, saveFile, openFile } from '@/lib/tauri';
import {
  Download,
  Upload,
  FileJson,
  FileSpreadsheet,
  AlertTriangle,
  CheckCircle,
  Info,
  Monitor,
  Globe,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function Backup() {
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importMode, setImportMode] = useState<ImportMode>('merge');
  const [result, setResult] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setIsDesktop(isTauri());
  }, []);

  const handleExportJSON = async () => {
    setExporting(true);
    setResult(null);
    try {
      const data = await exportAllData();
      const content = JSON.stringify(data, null, 2);
      const filename = `epad-backup-${new Date().toISOString().split('T')[0]}.json`;

      if (isDesktop) {
        // Tauri: Use native save dialog
        const saved = await saveFile(content, filename, {
          filters: [{ name: 'JSON', extensions: ['json'] }],
        });
        if (saved) {
          setResult({
            type: 'success',
            message: `Backup exportado: ${data.suppliers.length} fornecedores, ${data.agreements.length} acordos, ${data.payments.length} pagamentos`,
          });
        }
      } else {
        // Web: Download via blob
        const blob = new Blob([content], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setResult({
          type: 'success',
          message: `Backup exportado: ${data.suppliers.length} fornecedores, ${data.agreements.length} acordos, ${data.payments.length} pagamentos`,
        });
      }
    } catch (e: any) {
      setResult({ type: 'error', message: e.message });
    }
    setExporting(false);
  };

  const handleExportCSV = async () => {
    setExporting(true);
    setResult(null);
    try {
      const csv = await exportPaymentsCSV();
      const content = '\ufeff' + csv; // BOM for Excel
      const filename = `epad-pagamentos-${new Date().toISOString().split('T')[0]}.csv`;

      if (isDesktop) {
        // Tauri: Use native save dialog
        const saved = await saveFile(content, filename, {
          filters: [{ name: 'CSV', extensions: ['csv'] }],
        });
        if (saved) {
          setResult({ type: 'success', message: 'Pagamentos exportados em CSV' });
        }
      } else {
        // Web: Download via blob
        const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setResult({ type: 'success', message: 'Pagamentos exportados em CSV' });
      }
    } catch (e: any) {
      setResult({ type: 'error', message: e.message });
    }
    setExporting(false);
  };

  const handleImportDesktop = async () => {
    setImporting(true);
    setResult(null);

    try {
      const content = await openFile({
        filters: [{ name: 'JSON', extensions: ['json'] }],
      });

      if (content) {
        const data: ExportData = JSON.parse(content);
        await processImport(data);
      }
    } catch (e: any) {
      setResult({ type: 'error', message: `Erro na importação: ${e.message}` });
    }

    setImporting(false);
  };

  const handleImportWeb = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setResult(null);

    try {
      const text = await file.text();
      const data: ExportData = JSON.parse(text);
      await processImport(data);
    } catch (e: any) {
      setResult({ type: 'error', message: `Erro na importação: ${e.message}` });
    }

    setImporting(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const processImport = async (data: ExportData) => {
    // Validação básica
    if (!data.version || !data.suppliers || !data.agreements || !data.payments) {
      throw new Error('Arquivo inválido: estrutura incorreta');
    }

    const stats = await importData(data, importMode);
    setResult({
      type: 'success',
      message: `Importação concluída (${importMode}): ${stats.suppliers} fornecedores, ${stats.agreements} acordos, ${stats.payments} pagamentos`,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Backup & Importação</h1>
          <p className="text-gray-500">Exporte ou importe seus dados</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          {isDesktop ? (
            <>
              <Monitor className="h-4 w-4" />
              <span>Desktop (Tauri)</span>
            </>
          ) : (
            <>
              <Globe className="h-4 w-4" />
              <span>Web (PWA)</span>
            </>
          )}
        </div>
      </div>

      {/* Result message */}
      {result && (
        <div
          className={cn(
            'flex items-center gap-3 p-4 rounded-lg',
            result.type === 'success'
              ? 'bg-green-50 text-green-800 border border-green-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          )}
        >
          {result.type === 'success' ? (
            <CheckCircle className="h-5 w-5 text-green-600" />
          ) : (
            <AlertTriangle className="h-5 w-5 text-red-600" />
          )}
          <p>{result.message}</p>
        </div>
      )}

      {/* Export section */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Exportar Dados</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Export JSON */}
          <div className="border rounded-lg p-4">
            <div className="flex items-start gap-3 mb-4">
              <div className="p-2 bg-blue-100 rounded-lg">
                <FileJson className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h3 className="font-medium text-gray-900">Backup Completo (JSON)</h3>
                <p className="text-sm text-gray-500">
                  Exporta todos os dados: fornecedores, acordos e pagamentos
                </p>
              </div>
            </div>
            <button
              onClick={handleExportJSON}
              disabled={exporting}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              {exporting ? 'Exportando...' : 'Exportar JSON'}
            </button>
          </div>

          {/* Export CSV */}
          <div className="border rounded-lg p-4">
            <div className="flex items-start gap-3 mb-4">
              <div className="p-2 bg-green-100 rounded-lg">
                <FileSpreadsheet className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <h3 className="font-medium text-gray-900">Pagamentos (CSV)</h3>
                <p className="text-sm text-gray-500">
                  Exporta apenas pagamentos para Excel/Planilhas
                </p>
              </div>
            </div>
            <button
              onClick={handleExportCSV}
              disabled={exporting}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              {exporting ? 'Exportando...' : 'Exportar CSV'}
            </button>
          </div>
        </div>
      </div>

      {/* Import section */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Importar Dados</h2>

        <div className="space-y-4">
          {/* Import mode selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Modo de Importação
            </label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="importMode"
                  value="merge"
                  checked={importMode === 'merge'}
                  onChange={() => setImportMode('merge')}
                  className="text-primary focus:ring-primary"
                />
                <span className="text-sm">
                  <strong>Mesclar</strong>
                  <span className="text-gray-500"> - Atualiza existentes, adiciona novos</span>
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="importMode"
                  value="replace"
                  checked={importMode === 'replace'}
                  onChange={() => setImportMode('replace')}
                  className="text-primary focus:ring-primary"
                />
                <span className="text-sm">
                  <strong>Substituir</strong>
                  <span className="text-gray-500"> - Apaga tudo e importa</span>
                </span>
              </label>
            </div>
          </div>

          {/* Warning for replace mode */}
          {importMode === 'replace' && (
            <div className="flex items-start gap-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <AlertTriangle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-yellow-800">
                <strong>Atenção:</strong> O modo "Substituir" irá apagar todos os dados
                existentes antes de importar. Esta ação não pode ser desfeita.
              </div>
            </div>
          )}

          {/* File input - Desktop uses native dialog, Web uses file input */}
          {isDesktop ? (
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
              <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-600 mb-2">
                Clique para selecionar um arquivo JSON de backup
              </p>
              <button
                onClick={handleImportDesktop}
                disabled={importing}
                className={cn(
                  'inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200',
                  importing && 'opacity-50 cursor-not-allowed'
                )}
              >
                <Upload className="h-4 w-4" />
                {importing ? 'Importando...' : 'Selecionar Arquivo'}
              </button>
            </div>
          ) : (
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
              <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-600 mb-2">
                Selecione um arquivo JSON de backup
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleImportWeb}
                disabled={importing}
                className="hidden"
                id="file-import"
              />
              <label
                htmlFor="file-import"
                className={cn(
                  'inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 cursor-pointer',
                  importing && 'opacity-50 cursor-not-allowed'
                )}
              >
                <Upload className="h-4 w-4" />
                {importing ? 'Importando...' : 'Selecionar Arquivo'}
              </label>
            </div>
          )}

          {/* Info */}
          <div className="flex items-start gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <Info className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-800">
              <strong>Formato esperado:</strong> Arquivo JSON exportado por este sistema.
              O arquivo deve conter as chaves: version, suppliers, agreements, payments.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
