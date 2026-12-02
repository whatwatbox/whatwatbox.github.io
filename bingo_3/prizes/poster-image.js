export const POSTER_MAX_BYTES = 5 * 1024 * 1024;

export function validatePosterImage({ size, type, width, height }) {
  if (!['image/png', 'image/jpeg'].includes(type)) throw Error('ポスターはPNGまたはJPEGをご利用ください。');
  if (!size || size > POSTER_MAX_BYTES) throw Error('ポスターは5MB以下にしてください。');
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) throw Error('画像のサイズを確認できません。');
  if (width > 1200 || height > 1600) throw Error('ポスターは最大1200×1600pxにしてください。');
}

export function createPosterSelection(input, output, onChange, preview) {
  let data = '', error = '', loading = false, version = 0;
  function showPreview(value) { if (!preview) return; preview.hidden=!value; if(value) preview.src=value; else preview.removeAttribute('src'); }
  input.addEventListener('change', async () => {
    const current = ++version;
    data = ''; error = ''; loading = true;
    showPreview('');
    const file = input.files?.[0];
    if (!file) { loading = false; output.textContent = '画像未選択'; onChange(); return; }
    try {
      if (file.size > POSTER_MAX_BYTES) throw Error('ポスターは5MB以下にしてください。');
      if (!['image/png', 'image/jpeg'].includes(file.type)) throw Error('ポスターはPNGまたはJPEGをご利用ください。');
      const image = await createImageBitmap(file);
      try { validatePosterImage({ ...file, size: file.size, type: file.type, width: image.width, height: image.height }); }
      finally { image.close(); }
      const encoded = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(Error('画像を読み込めませんでした。'));
        reader.readAsDataURL(file);
      });
      if (current !== version) return;
      data = encoded;
      showPreview(data);
      output.textContent = file.name + ' を選択しました。フォームへの反映時に保存します。';
    } catch (failure) {
      if (current !== version) return;
      error = failure.message || '画像を読み込めませんでした。';
      output.textContent = error;
    } finally {
      if (current === version) { loading = false; onChange(); }
    }
  });
  return {
    getData() {
      if (loading) throw Error('ポスター画像を確認中です。少しお待ちください。');
      if (error) throw Error(error);
      return data;
    },
    restorePreview(value) {
      ++version; data = ''; error = ''; loading = false; input.value = '';
      const safe = typeof value === 'string' && value.length <= 6990540 && /^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
      showPreview(safe ? value : '');
    },
    reset() { ++version; data = ''; error = ''; loading = false; input.value = ''; showPreview(''); },
  };
}
