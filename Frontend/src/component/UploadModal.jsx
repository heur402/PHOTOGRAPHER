import { useState, useRef, useCallback } from 'react';
import { X, UploadCloud, FileImage, FileVideo, CheckCircle, AlertCircle } from 'lucide-react';
import { uploadFiles } from '../services/mediaService';

const formatSize = (bytes) => {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const UploadModal = ({ isOpen, onClose, onUploadSuccess }) => {
  const [files, setFiles]           = useState([]);
  const [description, setDescription] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading]   = useState(false);
  const inputRef = useRef(null);

  const addFiles = useCallback((incoming) => {
    const entries = Array.from(incoming).map(file => ({
      id:       `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
      file,
      progress: 0,
      status:   'pending',
      error:    null,
    }));
    setFiles(prev => [...prev, ...entries]);
  }, []);

  const removeFile = (id) => { if (!uploading) setFiles(prev => prev.filter(f => f.id !== id)); };
  const updateFile = (id, patch) => setFiles(prev => prev.map(f => f.id === id ? { ...f, ...patch } : f));

  const handleDrop = (e) => { e.preventDefault(); setIsDragging(false); addFiles(e.dataTransfer.files); };

  const handleUpload = async () => {
    if (!files.length || uploading) return;
    setUploading(true);
    setFiles(prev => prev.map(f => ({ ...f, status: 'uploading', progress: 0 })));
    try {
      await uploadFiles(files, (id, percent) => updateFile(id, { progress: percent }), description);
      setFiles(prev => prev.map(f => ({ ...f, status: 'done', progress: 100 })));
      onUploadSuccess?.();
      setTimeout(() => { setFiles([]); setDescription(''); onClose(); }, 1200);
    } catch (err) {
      setFiles(prev => prev.map(f =>
        f.status === 'uploading' ? { ...f, status: 'error', error: err.message } : f
      ));
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => { if (uploading) return; setFiles([]); setDescription(''); onClose(); };

  if (!isOpen) return null;

  const pendingCount = files.filter(f => f.status !== 'done').length;

  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in"
      onClick={handleClose}
    >
      <div
        className="bg-white dark:bg-gray-900 w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden border border-gray-100 dark:border-gray-800"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 flex justify-between items-start border-b border-gray-100 dark:border-gray-800">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-1">Upload to My Library</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Files are stored securely in the cloud</p>
          </div>
          <button
            onClick={handleClose}
            disabled={uploading}
            className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors p-1 disabled:opacity-40"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-4 space-y-4">
          {/* Dropzone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => !uploading && inputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
              uploading
                ? 'opacity-40 cursor-not-allowed border-gray-200 dark:border-gray-700'
                : isDragging
                ? 'border-brand bg-red-50 dark:bg-red-950/30 cursor-copy'
                : 'border-gray-300 dark:border-gray-700 hover:border-brand hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer'
            }`}
          >
            <input ref={inputRef} type="file" multiple accept="image/*,video/*" className="hidden" onChange={e => addFiles(e.target.files)} />
            <UploadCloud size={32} className="mx-auto mb-2 text-gray-400 dark:text-gray-500" />
            <p className="text-sm text-gray-700 dark:text-gray-300 mb-1">
              Drag & Drop <span className="text-brand font-medium">Photos & Videos</span> here, or{' '}
              <span className="text-brand font-medium underline">Browse</span>
            </p>
            <p className="text-xs text-gray-400 dark:text-gray-500">PNG, JPG, WEBP, GIF, MP4, MOV — up to 50MB each</p>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Description <span className="text-gray-400 font-normal">(optional — helps with search)</span></label>
            <input
              type="text"
              value={description}
              onChange={e => setDescription(e.target.value)}
              disabled={uploading}
              placeholder="e.g. Beach sunset, family trip 2024..."
              className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-800 dark:text-gray-200 placeholder-gray-400 outline-none focus:ring-2 focus:ring-brand disabled:opacity-40"
            />
          </div>

          {/* File List */}
          {files.length > 0 && (
            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
              {files.map(({ id, file, progress, status, error }) => {
                const isVideo = file.type.startsWith('video/');
                return (
                  <div key={id} className="flex items-center gap-3 bg-gray-50 dark:bg-gray-800 rounded-xl px-3 py-2.5">
                    <div className="w-8 h-8 rounded-lg bg-white dark:bg-gray-700 border border-gray-100 dark:border-gray-600 flex items-center justify-center shrink-0">
                      {isVideo
                        ? <FileVideo size={16} className="text-brand" />
                        : <FileImage size={16} className="text-brand" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center mb-1">
                        <p className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate">{file.name}</p>
                        <span className="text-xs text-gray-400 ml-2 shrink-0">{formatSize(file.size)}</span>
                      </div>
                      {status === 'error' ? (
                        <p className="text-xs text-red-500">{error}</p>
                      ) : (
                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5">
                          <div
                            className={`h-1.5 rounded-full transition-all duration-300 ${status === 'done' ? 'bg-green-500' : 'bg-brand'}`}
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      )}
                    </div>
                    <div className="shrink-0">
                      {status === 'done'    && <CheckCircle size={16} className="text-green-500" />}
                      {status === 'error'   && <AlertCircle size={16} className="text-red-500" />}
                      {status === 'pending' && (
                        <button
                          onClick={() => removeFile(id)}
                          className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
                        >
                          <X size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-800 flex justify-end gap-3">
          <button
            onClick={handleClose}
            disabled={uploading}
            className="px-5 py-2.5 rounded-lg font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            onClick={handleUpload}
            disabled={pendingCount === 0 || uploading}
            className="px-6 py-2.5 rounded-lg font-medium bg-brand text-white hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {uploading
              ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Uploading...</>
              : `Upload ${pendingCount > 0 ? `${pendingCount} File${pendingCount > 1 ? 's' : ''}` : 'Files'}`
            }
          </button>
        </div>
      </div>
    </div>
  );
};

export default UploadModal;
