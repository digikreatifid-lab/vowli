---
name: vowli-3d-r3f-motion
description: >-
  Enforces Vowli Invitation's two-layer 3D and motion architecture: on-demand React Three Fiber (R3F) + Drei
  for the Landing Page and Theme Catalog, and hardware-accelerated CSS 3D + 2.5D layered parallax for public
  invitations (/[slug]) with automatic low-end Android and reduced-motion fallbacks. Use this skill whenever
  building or editing the 3D envelope/card showcase, R3F Canvas components, cover gate animations, 2.5D floral
  parallax, or 3D ATM gift card tilt effects.
---

# Vowli 3D, React Three Fiber & Mobile Motion Standard

Mayoritas tamu undangan di Indonesia membuka tautan melalui *in-app browser* WhatsApp pada ponsel Android kelas menengah. Karena itu, arsitektur visual 3D Vowli wajib dipisahkan menjadi **dua lapisan ketat** agar promosi tetap memikat tanpa menguras baterai, memicu panas, atau menjatuhkan LCP mobile (`< 2,0 detik`).

---

## 1. Pemisahan Dua Lapisan 3D (Wajib Dipatuhi)

| Area Aplikasi | Teknologi yang Diizinkan | Teknologi yang Dilarang |
| :--- | :--- | :--- |
| **Landing Page (`/`) & Katalog Tema** | `@react-three/fiber` + `@react-three/drei` dengan `next/dynamic(..., { ssr: false })` dan `frameloop="demand"`, ditambah fallback statis otomatis | Loop render 60fps terus-menerus saat diam (`frameloop="always"`), shader post-processing berat |
| **Undangan Publik (`/[slug]`) & Preview (`/preview/[slug]`)** | CSS 3D Hardware-Accelerated (`perspective: 1200px`, `rotateX`/`rotateY`, `translate3d`) + Layered 2.5D Parallax | **DILARANG memuat bundle Three.js / R3F** di halaman undangan publik |

---

## 2. Standar React Three Fiber (Landing Page & Katalog)

### A. Dynamic Import Tanpa SSR + Poster Instan
Jangan pernah mengimpor `<Canvas>` di Server Component atau jalur bundel utama SSR. Sediakan poster visual beresolusi tinggi sebagai *placeholder* dan *fallback*:

```tsx
import dynamic from "next/dynamic";
import { EnvelopeStaticPoster } from "./EnvelopeStaticPoster";

const EnvelopeShowcaseCanvas = dynamic(
  () => import("./EnvelopeShowcaseCanvas").then((m) => m.EnvelopeShowcaseCanvas),
  {
    ssr: false,
    loading: () => <EnvelopeStaticPoster />,
  },
);
```

### B. On-Demand Rendering (`frameloop="demand"`) & `invalidate()`
1. Wajib memasang `frameloop="demand"` dan batas DPR wajar `dpr={[1, 1.75]}` pada `<Canvas>`:
   ```tsx
   <Canvas
     frameloop="demand"
     dpr={dpr}
     performance={{ min: 0.5 }}
     camera={{ position: [0, 0, 4.2], fov: 36 }}
     gl={{ antialias: true, powerPreference: "high-performance", alpha: true }}
   >
     <PerformanceMonitor
       onIncline={() => setDpr(1.75)}
       onDecline={() => setDpr(1)}
       flipflops={3}
       onFallback={() => setDpr(1)}
     >
       <EnvelopeScene />
     </PerformanceMonitor>
   </Canvas>
   ```
2. **Cara Kerja `invalidate()`**:
   - `invalidate()` dari `useThree()` hanya menjadwalkan 1 frame pada *tick* berikutnya, bukan me-render sinkron seketika.
   - Saat memulai animasi imperatif (mis. klik buka amplop 3D di hero), panggil `invalidate()` terlebih dahulu lalu mulai kalkulasi waktu di dalam `requestAnimationFrame` agar frame pertama tidak melompat (*jump*).
   - Saat melakukan *damping* posisi/rotasi dengan `THREE.MathUtils.damp`, panggil `invalidate()` **hanya** selama selisih terhadap target masih `> 0.0005`. Begitu konvergen, hentikan pemanggilan `invalidate()` sehingga GPU kembali *idle* (0 FPS).

### C. Larangan Keras di Dalam `useFrame` & Pointer Handler
- **DILARANG memanggil `setState` React** di dalam `useFrame`, `onPointerMove`, atau `setInterval`. Mutasi posisi/rotasi wajib mengubah objek Three.js langsung melalui `useRef` menggunakan `delta`:
  ```tsx
  // BENAR: Alokasikan objek di luar useFrame untuk mencegah sampah GC per frame
  const targetEuler = new THREE.Euler();

  useFrame(({ invalidate }, delta) => {
    const group = cardGroupRef.current;
    if (!group) return;
    const nextX = THREE.MathUtils.damp(group.rotation.x, targetEuler.x, 6, delta);
    const nextY = THREE.MathUtils.damp(group.rotation.y, targetEuler.y, 6, delta);
    if (Math.abs(nextX - group.rotation.x) > 0.0005 || Math.abs(nextY - group.rotation.y) > 0.0005) {
      group.rotation.set(nextX, nextY, 0);
      invalidate();
    }
  });
  ```
- Gunakan `visible={isOpen}` ketimbang *mount/unmount* mesh berulang saat interaksi.

---

## 3. Auto-Degrade Perangkat Ringan & Aksesibilitas

Sebelum merender `<EnvelopeShowcaseCanvas>` (di Landing Page) maupun partikel 2.5D (di halaman undangan publik), jalankan deteksi kapabilitas di *client*:

1. **Matikan WebGL & Tampilkan `EnvelopeStaticPoster` bila salah satu terpenuhi**:
   - `window.matchMedia("(prefers-reduced-motion: reduce)").matches === true`
   - WebGL tidak tersedia atau `failIfMajorPerformanceCaveat` gagal membuat konteks
   - Perangkat terdeteksi rendah daya: `(navigator.deviceMemory && navigator.deviceMemory <= 3)` atau `(navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4 && isMobileViewport)`
2. **Halaman Publik (`/[slug]`)**:
   - Wajib memeriksa `content.motion_enabled` **dan** `prefers-reduced-motion`.
   - Jika salah satu bernilai nonaktif/reduce, matikan seluruh animasi goyang ornamen, partikel kelopak melayang, *parallax*, serta *3D tilt* kartu rekening; tombol *"Buka Undangan"* langsung membuka konten dengan transisi `opacity` singkat (`200ms`).

---

## 4. Standar CSS 3D & 2.5D Halaman Undangan Publik (`/[slug]`)

1. **Hanya Animasikan `transform` dan `opacity`**:
   - **DILARANG** menganimasikan `top`, `left`, `margin`, `width`, `height`, `box-shadow`, atau `backdrop-filter` pada keyframe/scroll karena memicu *layout thrashing* dan *repaint* di WebView Android.
2. **CSS 3D Cover Gate (`Buka Undangan`)**:
   - Kontainer panggung sampul menggunakan `perspective: 1200px; overflow: hidden;`.
   - Daun pintu kiri/kanan (atau lipatan amplop atas) memakai `transform-style: preserve-3d`, `backface-visibility: hidden`, `transform-origin: left center` / `right center`, dan berputar `rotateY(-88deg)` / `rotateY(88deg)` dengan kurva `cubic-bezier(0.22, 1, 0.36, 1)` berdurasi `700ms–800ms`.
3. **Ornamen 2.5D & Kelopak Bunga**:
   - Maksimal **8–12 elemen kelopak ringan** (SVG/CSS murni) dengan `pointer-events: none` dan keyframe `translate3d(...) rotate(...)`. Hentikan partikel saat di luar viewport (`IntersectionObserver`) atau saat `document.hidden`.
4. **3D ATM Card Tilt + Metallic Sheen (Seksi Wedding Gift)**:
   - Kartu rekening merespons gerakan kursor/sentuhan ringan dengan kemiringan dibatasi `±8deg` (`--rx`, `--ry`) yang diperbarui lewat `requestAnimationFrame`, dilengkapi kilau gradien linear tipis (`opacity: 0 -> 0.22`) yang bergeser mengikuti sudut sentuh tanpa menghalangi tombol **Salin Rekening**.

---

## 5. Checklist Verifikasi

- [ ] `<Canvas>` dimuat lewat `next/dynamic` (`ssr: false`) dengan `frameloop="demand"`.
- [ ] Tidak ada pemanggilan `useState` setter di dalam `useFrame` atau `onPointerMove`.
- [ ] Saat kursor diam di Landing Page, loop R3F berhenti me-render frame baru.
- [ ] Bundle halaman `/[slug]` tidak mengimpor `three`, `@react-three/fiber`, atau `@react-three/drei`.
- [ ] Mode `prefers-reduced-motion: reduce` dan `content.motion_enabled = false` mematikan seluruh gerak dekoratif secara mulus.
