import { Upload, Download, Trash2, FileText } from 'lucide-react';
import { useState } from 'react';

const documents = [
  { id: 1, name: 'Plano de diseño A1.pdf', type: 'PDF', size: '2.5 MB', date: '2024-02-15', uploadedBy: 'Juan Pérez' },
  { id: 2, name: 'Renders 3D.zip', type: 'ZIP', size: '45 MB', date: '2024-02-10', uploadedBy: 'María García' },
  { id: 3, name: 'Comprobante pago cemento.jpg', type: 'JPG', size: '1.2 MB', date: '2024-02-18', uploadedBy: 'Admin' },
];

export function Documents() {
  const [_selectedFile, setSelectedFile] = useState<File | null>(null);

  return (
    <div className="space-y-6">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold leading-7 text-gray-900 sm:truncate sm:text-3xl sm:tracking-tight">
            Documentos
          </h2>
          <p className="mt-1 text-sm text-gray-500">Gestiona planos, recibos y documentación del proyecto.</p>
        </div>
        <div className="mt-4 flex sm:ml-4 sm:mt-0">
          <button
            type="button"
            className="inline-flex items-center rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <Upload className="-ml-0.5 mr-1.5 h-5 w-5" aria-hidden="true" />
            Subir Documento
          </button>
        </div>
      </div>

      {/* Upload Area */}
      <div className="rounded-lg border-2 border-dashed border-gray-300 p-6 text-center hover:border-gray-400 transition-colors">
        <Upload className="mx-auto h-12 w-12 text-gray-400" />
        <p className="mt-2 text-sm font-medium text-gray-900">
          Arrastra archivos aquí o haz clic para seleccionar
        </p>
        <p className="text-xs text-gray-500 mt-1">PDF, JPG, DWG hasta 50MB</p>
        <input
          type="file"
          className="hidden"
          onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
        />
      </div>

      {/* Documents List */}
      <div className="overflow-hidden bg-white shadow sm:rounded-md">
        <ul role="list" className="divide-y divide-gray-200">
          {documents.map((doc) => (
            <li key={doc.id} className="px-4 py-4 sm:px-6 hover:bg-gray-50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <FileText className="h-8 w-8 text-indigo-600 flex-shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-900">{doc.name}</p>
                    <p className="text-xs text-gray-500">
                      {doc.type} • {doc.size} • Subido por {doc.uploadedBy} • {doc.date}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button className="text-gray-400 hover:text-indigo-600 transition-colors">
                    <Download className="h-5 w-5" />
                  </button>
                  <button className="text-gray-400 hover:text-red-600 transition-colors">
                    <Trash2 className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
