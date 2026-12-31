/* Interactive 16:9 Cover Cropper & Automatic Server-Side Sharp Image Uploader */
window.OkanaganMedia = (() => {
  const modal = () => document.getElementById('crop-modal');
  const canvas = () => document.getElementById('crop-canvas');
  const zoomInput = () => document.getElementById('crop-zoom');

  function openCoverCropper(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read selected image file.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid image file.'));
        img.onload = () => startModal(img, file, resolve, reject);
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function startModal(img, file, resolve) {
    const m = modal();
    const cv = canvas();
    const ctx = cv.getContext('2d');
    const zoomEl = zoomInput();
    const stage = document.getElementById('crop-stage');

    const cw = cv.width; // 720
    const ch = cv.height; // 405 (exact 16:9)

    // Base scale covers the 16:9 viewport cleanly
    const baseScale = Math.max(cw / img.width, ch / img.height);
    let zoom = 1;
    let offsetX = 0;
    let offsetY = 0;
    let dragging = false;
    let startX = 0;
    let startY = 0;

    zoomEl.value = '1';
    m.hidden = false;

    function clampOffsets() {
      const drawW = img.width * baseScale * zoom;
      const drawH = img.height * baseScale * zoom;
      const maxX = Math.max(0, (drawW - cw) / 2);
      const maxY = Math.max(0, (drawH - ch) / 2);
      offsetX = Math.max(-maxX, Math.min(maxX, offsetX));
      offsetY = Math.max(-maxY, Math.min(maxY, offsetY));
    }

    function render() {
      clampOffsets();
      const drawW = img.width * baseScale * zoom;
      const drawH = img.height * baseScale * zoom;
      const dx = (cw - drawW) / 2 + offsetX;
      const dy = (ch - drawH) / 2 + offsetY;

      ctx.clearRect(0, 0, cw, ch);
      ctx.fillStyle = '#0d1b2a';
      ctx.fillRect(0, 0, cw, ch);
      ctx.drawImage(img, dx, dy, drawW, drawH);

      // Subtle rule-of-thirds frame guides
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo((cw / 3) * i, 0);
        ctx.lineTo((cw / 3) * i, ch);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, (ch / 3) * i);
        ctx.lineTo(cw, (ch / 3) * i);
        ctx.stroke();
      }
    }

    const onDown = (e) => {
      dragging = true;
      const pt = e.touches ? e.touches[0] : e;
      startX = pt.clientX;
      startY = pt.clientY;
    };

    const onMove = (e) => {
      if (!dragging) return;
      const pt = e.touches ? e.touches[0] : e;
      const rect = cv.getBoundingClientRect();
      const ratio = cw / Math.max(rect.width, 1);
      offsetX += (pt.clientX - startX) * ratio;
      offsetY += (pt.clientY - startY) * ratio;
      startX = pt.clientX;
      startY = pt.clientY;
      render();
    };

    const onUp = () => {
      dragging = false;
    };

    const onZoom = () => {
      zoom = parseFloat(zoomEl.value) || 1;
      render();
    };

    function cleanup() {
      m.hidden = true;
      stage.removeEventListener('mousedown', onDown);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      stage.removeEventListener('touchstart', onDown);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
      zoomEl.removeEventListener('input', onZoom);
      document.getElementById('crop-cancel').onclick = null;
      document.getElementById('crop-cancel-x').onclick = null;
      document.getElementById('crop-apply').onclick = null;
    }

    stage.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    stage.addEventListener('touchstart', onDown, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onUp);
    zoomEl.addEventListener('input', onZoom);

    document.getElementById('crop-cancel').onclick = () => {
      cleanup();
      resolve(null);
    };
    document.getElementById('crop-cancel-x').onclick = () => {
      cleanup();
      resolve(null);
    };
    document.getElementById('crop-apply').onclick = () => {
      const drawW = img.width * baseScale * zoom;
      const drawH = img.height * baseScale * zoom;
      const dx = (cw - drawW) / 2 + offsetX;
      const dy = (ch - drawH) / 2 + offsetY;

      const normX = Math.max(0, Math.min(1, -dx / drawW));
      const normY = Math.max(0, Math.min(1, -dy / drawH));
      const normW = Math.max(0.05, Math.min(1 - normX, cw / drawW));
      const normH = Math.max(0.05, Math.min(1 - normY, ch / drawH));

      cleanup();
      resolve({ x: normX, y: normY, width: normW, height: normH });
    };

    render();
  }

  async function uploadImage(file, preset = 'cover', options = {}) {
    let crop = options.crop || null;
    if (preset === 'cover' && options.interactive !== false) {
      crop = await openCoverCropper(file);
      if (!crop) return null; // User canceled crop modal
    }

    const fd = new FormData();
    fd.append('file', file);
    fd.append('preset', preset);
    if (crop) fd.append('crop', JSON.stringify(crop));

    const res = await fetch('/api/upload/image', {
      method: 'POST',
      body: fd,
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Image upload failed');
    }
    return data.image;
  }

  return { uploadImage, openCoverCropper };
})();
