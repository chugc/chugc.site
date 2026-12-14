(function () {
  'use strict';
  const MAX_INPUT = 7 * 1024 * 1024;
  const MAX_OUTPUT = 512 * 1024;
  const MAX_PIXELS = 60000000;
  function dimensionsSafe(width, height) {
    return Number.isSafeInteger(width) && Number.isSafeInteger(height) && width > 0 && height > 0 && width <= 20000 && height <= 20000 && width * height <= MAX_PIXELS;
  }
  // Inspect headers before decoding. A tiny compressed decompression bomb can
  // otherwise cause a mobile browser to allocate an enormous bitmap first.
  async function safeHeader(file) {
    const bytes=new Uint8Array(await file.arrayBuffer());
    if (bytes.length < 24) return false;
    const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    const word=p=>String.fromCharCode(...bytes.subarray(p,p+4));
    if (file.type === 'image/png') {
      return [137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v) && word(12)==='IHDR' && view.getUint32(8)===13 && dimensionsSafe(view.getUint32(16),view.getUint32(20));
    }
    if (file.type === 'image/jpeg') {
      if (bytes[0]!==0xff || bytes[1]!==0xd8) return false;
      let p=2;
      while(p+4<=bytes.length){
        if(bytes[p++]!==0xff)return false;
        while(p<bytes.length && bytes[p]===0xff)p++;
        const marker=bytes[p++];
        if(marker===0xda || marker===0xd9)return false;
        if(marker===0x01 || (marker>=0xd0 && marker<=0xd7))continue;
        if(p+2>bytes.length)return false;
        const length=view.getUint16(p);
        if(length<2 || p+length>bytes.length)return false;
        if([0xc0,0xc1,0xc2].includes(marker))return length>=8 && dimensionsSafe(view.getUint16(p+5),view.getUint16(p+3));
        p+=length;
      }
      return false;
    }
    if (file.type === 'image/webp') {
      if(word(0)!=='RIFF' || word(8)!=='WEBP' || view.getUint32(4,true)+8!==bytes.length)return false;
      let p=12, found=false;
      while(p+8<=bytes.length){
        const name=word(p),length=view.getUint32(p+4,true),data=p+8,next=data+length+(length&1);
        if(next>bytes.length)return false;
        if(name==='VP8X' && length===10){
          if(bytes[data]&0x02)return false;
          const w=1+bytes[data+4]+(bytes[data+5]<<8)+(bytes[data+6]<<16);
          const h=1+bytes[data+7]+(bytes[data+8]<<8)+(bytes[data+9]<<16);
          if(!dimensionsSafe(w,h))return false;
        }else if(name==='VP8 ' && length>=10 && bytes[data+3]===0x9d && bytes[data+4]===0x01 && bytes[data+5]===0x2a){
          if(!dimensionsSafe(view.getUint16(data+6,true)&0x3fff,view.getUint16(data+8,true)&0x3fff))return false;found=true;
        }else if(name==='VP8L' && length>=5 && bytes[data]===0x2f){
          const bits=view.getUint32(data+1,true);
          if(!dimensionsSafe((bits&0x3fff)+1,((bits>>>14)&0x3fff)+1))return false;found=true;
        }
        p=next;
      }
      return p===bytes.length && found;
    }
    return false;
  }
  // Some devices may still lack enough memory for very high-resolution images;
  // fail without uploading rather than retaining the uncompressed original.
  async function prepare(file) {
    if (!file || file.size > MAX_INPUT || !['image/jpeg','image/png','image/webp'].includes(file.type)) throw new Error('invalid_image');
    let bitmap;
    try {
      if (!await safeHeader(file)) throw new Error('invalid_image');
      bitmap = await createImageBitmap(file);
      if (!bitmap.width || !bitmap.height || bitmap.width * bitmap.height > MAX_PIXELS) throw new Error('invalid_image');
      for (const maximum of [1600, 1200, 900, 720]) {
        const scale = Math.min(1, maximum / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const context = canvas.getContext('2d');
        if (!context) throw new Error('invalid_image');
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        for (const quality of [.82, .68, .52, .40]) {
          const image = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', quality));
          if (image && ['image/webp','image/png'].includes(image.type) && image.size > 0 && image.size <= MAX_OUTPUT) return image;
          // Some browsers fall back to PNG, whose size is not affected by quality.
          if (image && image.type === 'image/png') break;
        }
      }
      throw new Error('invalid_image');
    } catch (_) {
      throw new Error('invalid_image');
    } finally {
      if (bitmap) bitmap.close();
    }
  }
  window.NightImagePrep = Object.freeze({prepare});
}());
