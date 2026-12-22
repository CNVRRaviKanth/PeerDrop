/**
 * Calculates the SHA-256 hash of a File or Blob using the native Web Crypto API.
 * @param {File|Blob} file 
 * @returns {Promise<string>} Hex representation of the hash
 */
export const calculateSHA256 = async (file) => {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  
  // Convert ArrayBuffer to hex string
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  
  return hashHex;
};

/**
 * Helper to trigger a download of the received file blob
 * @param {Blob} blob 
 * @param {string} fileName 
 */
export const downloadBlob = (blob, fileName) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 100);
};

// 64KB is generally the safe max chunk size for cross-browser RTCDataChannel
export const CHUNK_SIZE = 64 * 1024; 
