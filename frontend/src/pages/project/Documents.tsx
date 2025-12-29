import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { documentsAPI } from '../../api/client';
import { Upload, FileText, Download, Trash2, Image } from 'lucide-react';
import axios from 'axios';

const API_URL = 'http://localhost:3001';

export function Documents() {
  const { id } = useParams<{ id: string }>();
  const projectId = parseInt(id || '0');
  const queryClient = useQueryClient();
  
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const { data: documents, isLoading } = useQuery({
    queryKey: ['documents', projectId],
    queryFn: () => documentsAPI.getByProject(projectId),
    enabled: !!projectId
  });

  const deleteMutation = useMutation({
    mutationFn: (docId: number) => documentsAPI.delete(docId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents', projectId] });
    }
  });

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const file = files[0];
    const formData = new FormData();
    formData.append('file', file);
    formData.append('project_id', projectId.toString());
    formData.append('name', file.name);
    formData.append('type', getFileType(file.name));

    try {
      setUploading(true);
      setUploadProgress(0);

      const token = localStorage.getItem('token');
      await axios.post(`${API_URL}/api/documents`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${token}`
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = progressEvent.total
            ? Math.round((progressEvent.loaded * 100) / progressEvent.total)
            : 0;
          setUploadProgress(percentCompleted);
        }
      });

      queryClient.invalidateQueries({ queryKey: ['documents', projectId] });
    } catch (error) {
      console.error('Error uploading file:', error);
      alert('Error al subir archivo');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleUpload(e.dataTransfer.files);
  }, [projectId]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const getFileType = (filename: string): string => {
    const ext = filename.split('.').pop()?.toLowerCase();
    const typeMap: { [key: string]: string } = {
      'pdf': 'plano',
      'dwg': 'plano',
      'jpg': 'foto',
      'jpeg': 'foto',
      'png': 'foto',
      'doc': 'contrato',
      'docx': 'contrato',
      'xls': 'reporte',
      'xlsx': 'reporte'
    };
    return typeMap[ext || ''] || 'general';
  };

  const getFileIcon = (filename: string) => {
    const ext = filename.split('.').pop()?.toLowerCase();
    if (['jpg', 'jpeg', 'png'].includes(ext || '')) {
      return <Image className="w-8 h-8 text-purple-600" />;
    }
    return <FileText className="w-8 h-8 text-blue-600" />;
  };

  const documentsList = documents?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Documentos</h2>
          <p className="text-gray-500">{documentsList.length} archivos totales</p>
        </div>
      </div>

      {/* Zona de drag and drop */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
          isDragging 
            ? 'border-blue-500 bg-blue-50' 
            : 'border-gray-300 bg-gray-50 hover:border-gray-400'
        }`}
      >
        <Upload className={`w-12 h-12 mx-auto mb-4 ${isDragging ? 'text-blue-500' : 'text-gray-400'}`} />
        <p className="text-lg font-medium text-gray-700 mb-2">
          {isDragging ? 'Suelta el archivo aquí' : 'Arrastra archivos aquí'}
        </p>
        <p className="text-sm text-gray-500 mb-4">
          o haz clic para seleccionar archivos
        </p>
        <input
          type="file"
          id="file-upload"
          className="hidden"
          onChange={(e) => handleUpload(e.target.files)}
          accept=".pdf,.jpg,.jpeg,.png,.dwg,.doc,.docx,.xls,.xlsx"
        />
        <label
          htmlFor="file-upload"
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          Seleccionar Archivo
        </label>
        <p className="text-xs text-gray-400 mt-4">
          PDF, JPG, PNG, DWG (máx. 10MB)
        </p>
      </div>

      {/* Barra de progreso */}
      {uploading && (
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">Subiendo archivo...</span>
            <span className="text-sm text-gray-500">{uploadProgress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all" 
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Lista de documentos */}
      {isLoading ? (
        <div className="text-center py-12">Cargando documentos...</div>
      ) : documentsList.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          No hay documentos. Sube el primero usando el área de arriba.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {documentsList.map((doc: any) => (
            <div 
              key={doc.id}
              className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-start gap-3">
                <div className="p-2 bg-gray-100 rounded-lg">
                  {getFileIcon(doc.name)}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-gray-900 truncate">{doc.name}</h3>
                  <p className="text-sm text-gray-500 mt-1">
                    <span className="inline-flex px-2 py-0.5 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                      {doc.type}
                    </span>
                  </p>
                  <p className="text-xs text-gray-400 mt-2">
                    Subido por {doc.uploader_name || 'Usuario'} <br />
                    {new Date(doc.created_at).toLocaleDateString('es-MX')}
                  </p>
                </div>
              </div>
              <div className="flex gap-2 mt-4 pt-4 border-t border-gray-200">
                <a
                  href={`${API_URL}/api/documents/download/${doc.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  <Download className="w-4 h-4" />
                  Descargar
                </a>
                <button
                  onClick={() => {
                    if (confirm('¿Eliminar este documento?')) {
                      deleteMutation.mutate(doc.id);
                    }
                  }}
                  disabled={deleteMutation.isPending}
                  className="flex items-center justify-center gap-2 px-3 py-2 text-sm border border-red-300 text-red-600 rounded-lg hover:bg-red-50 disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
