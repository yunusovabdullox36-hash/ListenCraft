const GRADE_SALT = 'listencraft_grade_v1';

const normalizeText = (value = '') => String(value).trim().toLowerCase();

/** FNV-style hash — answer text never stored in exported HTML. */
export const hashValue = (value) => {
  const str = GRADE_SALT + String(value ?? '');
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < str.length; i += 1) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193);
    h2 = Math.imul(h2 ^ ch, 0x01000193);
  }
  return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
};

/** Student-facing question payload (no correct answers). */
export const toStudentQuestions = (questions = []) =>
  questions.map((q) => {
    const base = { type: q.type, text: q.text, points: q.points };

    switch (q.type) {
      case 'MCQ':
        return { ...base, options: [...(q.options || [])] };
      case 'T/F':
        return { ...base };
      case 'Fill':
      case 'Short':
        return { ...base };
      case 'Match': {
        const pairs = q.pairs || [];
        const choices = [...new Set(pairs.map((p) => p.right).filter(Boolean))];
        shuffleInPlace(choices);
        return {
          ...base,
          pairs: pairs.map((p) => ({ left: p.left })),
          choices,
        };
      }
      case 'Order': {
        const items = [...(q.items || [])];
        shuffleInPlace(items);
        return { ...base, items };
      }
      default:
        return base;
    }
  });

/** Hashed answer key for grading (no plain-text answers in export). */
export const toAnswerKey = (questions = []) =>
  questions.map((q) => {
    switch (q.type) {
      case 'MCQ':
        return { t: 'MCQ', h: hashValue(q.correctIndex) };
      case 'T/F':
        return { t: 'TF', h: hashValue(q.correctValue) };
      case 'Fill':
      case 'Short':
        return { t: q.type, h: hashValue(normalizeText(q.correctAnswer)) };
      case 'Match':
        return { t: 'Match', h: (q.pairs || []).map((pair) => hashValue(pair.right)) };
      case 'Order':
        return { t: 'Order', h: hashValue((q.items || []).join('\u001f')) };
      default:
        return { t: q.type };
    }
  });

export const encodeAnswerKey = (answerKey) => {
  const json = JSON.stringify(answerKey);
  if (typeof globalThis !== 'undefined' && typeof globalThis.btoa === 'function') {
    return globalThis.btoa(
      globalThis.encodeURIComponent(json).replace(/%([0-9A-F]{2})/g, (_, hex) =>
        String.fromCharCode(parseInt(hex, 16))
      )
    );
  }
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
  let output = '';
  for (let i = 0; i < binary.length; i += 3) {
    const a = binary.charCodeAt(i);
    const b = i + 1 < binary.length ? binary.charCodeAt(i + 1) : 0;
    const c = i + 2 < binary.length ? binary.charCodeAt(i + 2) : 0;
    const bitmap = (a << 16) | (b << 8) | c;
    output += chars.charAt((bitmap >> 18) & 63);
    output += chars.charAt((bitmap >> 12) & 63);
    output += i + 1 < binary.length ? chars.charAt((bitmap >> 6) & 63) : '=';
    output += i + 2 < binary.length ? chars.charAt(bitmap & 63) : '=';
  }
  return output;
};

function shuffleInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}
