/* 6 kotak kode OTP: ketik, tempel, panah, backspace. onLengkap dipanggil saat semua terisi. */
import { useRef } from 'react';

export default function KotakOtp({ nilai, onChange, onLengkap, panjang = 6 }) {
  const ref = useRef([]);
  const fokus = (i) => ref.current[Math.max(0, Math.min(panjang - 1, i))]?.focus();
  const ubah = (arr) => {
    onChange(arr);
    if (arr.every((d) => d !== '')) onLengkap?.(arr.join(''));
  };
  return (
    <div
      className="flex justify-center gap-2 sm:gap-3"
      onPaste={(e) => {
        e.preventDefault();
        const t = (e.clipboardData.getData('text') ?? '').replace(/\D/g, '').slice(0, panjang);
        if (!t) return;
        const arr = [...nilai];
        t.split('').forEach((c, i) => (arr[i] = c));
        ubah(arr);
        fokus(Math.min(t.length, panjang - 1));
      }}
    >
      {nilai.map((d, i) => (
        <input
          key={i}
          ref={(el) => (ref.current[i] = el)}
          value={d}
          inputMode="numeric"
          maxLength={1}
          placeholder="•"
          aria-label={`Digit ${i + 1}`}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            const c = e.target.value.replace(/\D/g, '').slice(-1);
            const arr = [...nilai];
            arr[i] = c;
            ubah(arr);
            if (c && i < panjang - 1) fokus(i + 1);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !nilai[i] && i > 0) {
              const arr = [...nilai];
              arr[i - 1] = '';
              onChange(arr);
              fokus(i - 1);
            } else if (e.key === 'ArrowLeft') fokus(i - 1);
            else if (e.key === 'ArrowRight') fokus(i + 1);
          }}
          className="size-12 rounded-xl border-2 border-line bg-white text-center text-xl font-bold text-ink outline-none focus:border-navy focus:ring-4 focus:ring-soft sm:size-14"
        />
      ))}
    </div>
  );
}
