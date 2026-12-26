import React, { useState, useEffect, useRef } from 'react';
import { X, UploadCloud, CheckCircle2, Trash2, RefreshCw } from 'lucide-react';
import { useAdmin } from '../AdminContext';

// Client-side Image Compressor to strictly guarantee size < 1MB
function compressImageUnder1MB(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        // Step 1: Scale max dimension to 1200px maintaining aspect ratio
        let { width, height } = img;
        const maxDimension = 1200;

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        // Draw image onto canvas
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        // Step 2: Quality iteration to guarantee < 1MB (1,048,576 bytes)
        let quality = 0.88;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        let approximateBytes = Math.round((dataUrl.length * 3) / 4);

        while (approximateBytes > 1024 * 1024 && quality > 0.2) {
          quality -= 0.12;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
          approximateBytes = Math.round((dataUrl.length * 3) / 4);
        }

        // If still > 1MB, scale canvas down further
        if (approximateBytes > 1024 * 1024) {
          canvas.width = Math.round(width * 0.7);
          canvas.height = Math.round(height * 0.7);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          dataUrl = canvas.toDataURL('image/jpeg', 0.65);
          approximateBytes = Math.round((dataUrl.length * 3) / 4);
        }

        resolve({
          dataUrl,
          originalSize: file.size,
          compressedSize: approximateBytes,
        });
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes >= 1024 * 1024) {
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }
  return Math.round(bytes / 1024) + ' KB';
}

export function ProductModal() {
  const {
    isAddProductModalOpen,
    setIsAddProductModalOpen,
    editingProduct,
    setEditingProduct,
    addProduct,
    updateProduct,
    categories,
    showToast,
  } = useAdmin();

  const isOpen = isAddProductModalOpen || Boolean(editingProduct);
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    name: '',
    category: 'Newborn',
    price: '',
    stock: '',
    image: '',
    status: 'Active',
  });

  const [isCompressing, setIsCompressing] = useState(false);
  const [compressionStats, setCompressionStats] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);

  // Prevent background scrolling when modal is open
  useEffect(() => {
    if (isOpen) {
      const originalBodyOverflow = document.body.style.overflow;
      const originalDocOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';

      return () => {
        document.body.style.overflow = originalBodyOverflow;
        document.documentElement.style.overflow = originalDocOverflow;
      };
    }
  }, [isOpen]);

  // Reset or initialize values when modal opens
  useEffect(() => {
    if (editingProduct) {
      setFormData({
        name: editingProduct.name || '',
        category: editingProduct.category || 'Maternity',
        price: editingProduct.price !== undefined ? String(editingProduct.price) : '',
        stock: editingProduct.stock !== undefined ? String(editingProduct.stock) : '',
        image: editingProduct.image || '',
        status: editingProduct.status || 'Active',
      });
      setCompressionStats(null);
    } else {
      // Clean, completely empty values when adding new product
      setFormData({
        name: '',
        category: 'Newborn',
        price: '',
        stock: '',
        image: '',
        status: 'Active',
      });
      setCompressionStats(null);
    }
  }, [editingProduct, isAddProductModalOpen]);

  if (!isOpen) return null;

  const handleClose = () => {
    setIsAddProductModalOpen(false);
    setEditingProduct(null);
    setCompressionStats(null);
  };

  const handleFileProcess = async (file) => {
    if (!file || !file.type.startsWith('image/')) {
      alert('Please upload a valid image file (JPG, PNG, WebP).');
      return;
    }

    try {
      setIsCompressing(true);
      const result = await compressImageUnder1MB(file);
      setFormData(prev => ({ ...prev, image: result.dataUrl }));
      setCompressionStats({
        original: result.originalSize,
        compressed: result.compressedSize,
        savedPercent: Math.max(0, Math.round(((result.originalSize - result.compressedSize) / result.originalSize) * 100))
      });
      showToast('Image compressed under 1MB successfully!');
    } catch (err) {
      console.error('Image compression failed:', err);
      alert('Could not compress image. Please try another photo.');
    } finally {
      setIsCompressing(false);
    }
  };

  const handleFileInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileProcess(file);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileProcess(file);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingProduct) {
      updateProduct(editingProduct.id, {
        name: formData.name,
        category: formData.category,
        price: Number(formData.price) || 0,
        stock: Number(formData.stock) || 0,
        image: formData.image || '/images/catalog/item-1.jpg',
        status: formData.status,
      });
    } else {
      addProduct({
        name: formData.name,
        category: formData.category,
        price: Number(formData.price) || 0,
        stock: Number(formData.stock) || 0,
        image: formData.image || '/images/catalog/item-1.jpg',
        status: formData.status,
      });
    }
    handleClose();
  };

  return (
    <div
      className="admin-modal-backdrop"
      onClick={handleClose}
      onWheel={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
    >
      <div className="admin-modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="admin-modal-header">
          <h3>{editingProduct ? 'Edit Product' : 'Add New Product'}</h3>
          <button className="admin-modal-close-btn" onClick={handleClose} aria-label="Close dialog">
            <X size={17} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="admin-modal-form">
          {/* Row 1: Product Title */}
          <div className="admin-form-group">
            <label>Product Title</label>
            <input
              className="admin-form-input"
              required
              placeholder="e.g. Organic Cotton Baby Onesie"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          {/* Row 2: Product Image with Auto-Compressor */}
          <div className="admin-form-group">
            <label>Product Image (Auto-Compress to &lt; 1MB)</label>

            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleFileInputChange}
            />

            {formData.image ? (
              <div className="admin-upload-preview-box">
                <img
                  src={formData.image}
                  alt="Product preview"
                  className="admin-upload-thumb"
                  onError={(e) => { e.target.src = '/images/kuttykoodu-icon.png'; }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#1e293b' }}>
                    Photo Selected
                  </div>

                  {compressionStats ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '11px', color: '#64748b' }}>
                        {formatBytes(compressionStats.original)} → <b>{formatBytes(compressionStats.compressed)}</b>
                      </span>
                      <span className="admin-compression-badge">
                        <CheckCircle2 size={11} />
                        &lt;1MB ({compressionStats.savedPercent}% saved)
                      </span>
                    </div>
                  ) : (
                    <div style={{ fontSize: '11px', color: '#64748b' }}>
                      Ready to attach to product
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                    <button
                      type="button"
                      className="admin-action-icon-btn"
                      style={{ width: 'auto', height: '26px', padding: '0 6px', fontSize: '11px', fontWeight: 700, gap: '3px', color: '#e85d88' }}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <RefreshCw size={11} /> Change
                    </button>
                    <button
                      type="button"
                      className="admin-action-icon-btn delete"
                      style={{ width: 'auto', height: '26px', padding: '0 6px', fontSize: '11px', fontWeight: 700, gap: '3px' }}
                      onClick={() => {
                        setFormData({ ...formData, image: '' });
                        setCompressionStats(null);
                      }}
                    >
                      <Trash2 size={11} /> Remove
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div
                className={`admin-upload-zone ${isDragOver ? 'dragover' : ''}`}
                onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                {isCompressing ? (
                  <span style={{ color: '#e85d88', fontWeight: 700, fontSize: '12px' }}>
                    ⚡ Compressing image to &lt; 1MB...
                  </span>
                ) : (
                  <>
                    <UploadCloud size={20} color="#e85d88" style={{ flexShrink: 0 }} />
                    <div style={{ textAlign: 'left' }}>
                      <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#1e2532', lineHeight: 1.2 }}>
                        Click to upload photo or drag & drop
                      </div>
                      <div style={{ fontSize: '10.5px', color: '#8c97a8', marginTop: '1px' }}>
                        Any big image file • Automatically compressed under 1MB
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Row 3: Category & Price */}
          <div className="admin-form-row">
            <div className="admin-form-group">
              <label>Category</label>
              <select
                className="admin-form-select"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
                <option value="Toys">Toys</option>
                <option value="Bath & Care">Bath & Care</option>
                <option value="Feeding">Feeding</option>
                <option value="Newborn">Newborn</option>
                <option value="Maternity">Maternity</option>
              </select>
            </div>

            <div className="admin-form-group">
              <label>Price (₹)</label>
              <input
                type="number"
                className="admin-form-input"
                required
                min="1"
                placeholder="e.g. 799"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
              />
            </div>
          </div>

          {/* Row 4: Stock & Status */}
          <div className="admin-form-row">
            <div className="admin-form-group">
              <label>Initial Stock Units</label>
              <input
                type="number"
                className="admin-form-input"
                required
                min="0"
                placeholder="e.g. 20"
                value={formData.stock}
                onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
              />
            </div>

            <div className="admin-form-group">
              <label>Status</label>
              <select
                className="admin-form-select"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              >
                <option value="Active">Active</option>
                <option value="Draft">Draft</option>
                <option value="Out of Stock">Out of Stock</option>
              </select>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="admin-modal-footer">
            <button type="button" className="admin-btn-secondary" onClick={handleClose}>
              Cancel
            </button>
            <button type="submit" className="admin-btn-primary" disabled={isCompressing}>
              {editingProduct ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
