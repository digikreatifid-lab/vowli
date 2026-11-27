"use client";

import { ContactShadows, PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { ShowcaseFinishPreset } from "@/components/landing/deviceCapability";

export interface EnvelopeShowcaseCanvasProps {
  finish: ShowcaseFinishPreset;
  isOpen: boolean;
  onToggleOpen: () => void;
  brideName?: string;
  groomName?: string;
  slugPreview?: string;
}

function createPopEditorialCardTexture(params: {
  finish: ShowcaseFinishPreset;
  brideName: string;
  groomName: string;
  slugPreview: string;
}): THREE.CanvasTexture {
  const { finish, brideName, groomName, slugPreview } = params;
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = finish.cardPaperHex;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = finish.cardInkHex;
    ctx.globalAlpha = 0.14;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(38, 38, canvas.width - 76, canvas.height - 76, [220, 220, 34, 34]);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Pita kapsul atas
    ctx.fillStyle = finish.badgeBgHex;
    ctx.beginPath();
    ctx.roundRect(canvas.width / 2 - 148, 104, 296, 50, 25);
    ctx.fill();

    ctx.fillStyle = finish.badgeTextHex;
    ctx.textAlign = "center";
    ctx.font = "700 19px sans-serif";
    ctx.fillText("UNDANGAN PERNIKAHAN", canvas.width / 2, 136);

    const safeBride = (brideName.trim() || "Citra").slice(0, 14);
    const safeGroom = (groomName.trim() || "Dimas").slice(0, 14);
    const maxLen = Math.max(safeBride.length, safeGroom.length);
    const nameFontPx = maxLen > 10 ? 68 : maxLen > 7 ? 78 : 90;

    ctx.fillStyle = finish.cardInkHex;
    ctx.font = `700 ${nameFontPx}px Georgia, serif`;
    ctx.fillText(safeBride, canvas.width / 2, 290);

    ctx.fillStyle = finish.cardAccentHex;
    ctx.font = "italic 46px Georgia, serif";
    ctx.fillText("&", canvas.width / 2, 358);

    ctx.fillStyle = finish.cardInkHex;
    ctx.font = `700 ${nameFontPx}px Georgia, serif`;
    ctx.fillText(safeGroom, canvas.width / 2, 452);

    ctx.fillStyle = finish.linerHex;
    ctx.beginPath();
    ctx.roundRect(86, 520, canvas.width - 172, 132, 26);
    ctx.fill();

    ctx.fillStyle = finish.cardInkHex;
    ctx.font = "700 25px sans-serif";
    ctx.fillText("MINGGU · 14 FEBRUARI 2027", canvas.width / 2, 576);

    ctx.font = "600 20px sans-serif";
    ctx.globalAlpha = 0.78;
    ctx.fillText("09.00 WIB · The Dharmawangsa Jakarta", canvas.width / 2, 620);
    ctx.globalAlpha = 1;

    ctx.fillStyle = finish.cardInkHex;
    ctx.beginPath();
    ctx.roundRect(canvas.width / 2 - 196, 714, 392, 68, 34);
    ctx.fill();

    ctx.fillStyle = finish.cardPaperHex;
    ctx.font = "700 23px monospace";
    const truncSlug = slugPreview.length > 18 ? `${slugPreview.slice(0, 17)}…` : slugPreview;
    ctx.fillText(`vowli.art/${truncSlug}`, canvas.width / 2, 757);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function EnvelopeScene({
  finish,
  isOpen,
  onToggleOpen,
  brideName = "Citra",
  groomName = "Dimas",
  slugPreview = "citra-dimas",
}: EnvelopeShowcaseCanvasProps) {
  const { invalidate } = useThree();

  const rootGroupRef = useRef<THREE.Group | null>(null);
  const flapPivotRef = useRef<THREE.Group | null>(null);
  const cardMeshRef = useRef<THREE.Mesh | null>(null);
  const sealGroupRef = useRef<THREE.Group | null>(null);

  const pointerTargetRef = useRef({ rx: 0.05, ry: -0.18 });
  const openTargetRef = useRef(isOpen ? 1 : 0);

  const cardTexture = useMemo(
    () =>
      createPopEditorialCardTexture({
        finish,
        brideName,
        groomName,
        slugPreview,
      }),
    [finish, brideName, groomName, slugPreview],
  );

  useEffect(() => {
    invalidate();
    return () => {
      cardTexture.dispose();
    };
  }, [cardTexture, invalidate]);

  const pocketShapes = useMemo(() => {
    const topFlap = new THREE.Shape();
    topFlap.moveTo(-1.34, 0);
    topFlap.lineTo(1.34, 0);
    topFlap.lineTo(0, -1.04);
    topFlap.closePath();

    const innerLinerFlap = new THREE.Shape();
    innerLinerFlap.moveTo(-1.24, -0.03);
    innerLinerFlap.lineTo(1.24, -0.03);
    innerLinerFlap.lineTo(0, -0.94);
    innerLinerFlap.closePath();

    const leftFold = new THREE.Shape();
    leftFold.moveTo(-1.35, 0.74);
    leftFold.lineTo(-0.14, -0.18);
    leftFold.lineTo(-1.35, -1.08);
    leftFold.closePath();

    const rightFold = new THREE.Shape();
    rightFold.moveTo(1.35, 0.74);
    rightFold.lineTo(0.14, -0.18);
    rightFold.lineTo(1.35, -1.08);
    rightFold.closePath();

    const bottomFold = new THREE.Shape();
    bottomFold.moveTo(-1.35, -1.08);
    bottomFold.lineTo(-0.24, -0.08);
    bottomFold.lineTo(0.24, -0.08);
    bottomFold.lineTo(1.35, -1.08);
    bottomFold.closePath();

    return {
      topFlapGeo: new THREE.ShapeGeometry(topFlap),
      innerLinerFlapGeo: new THREE.ShapeGeometry(innerLinerFlap),
      leftFoldGeo: new THREE.ShapeGeometry(leftFold),
      rightFoldGeo: new THREE.ShapeGeometry(rightFold),
      bottomFoldGeo: new THREE.ShapeGeometry(bottomFold),
    };
  }, []);

  useEffect(() => {
    return () => {
      pocketShapes.topFlapGeo.dispose();
      pocketShapes.innerLinerFlapGeo.dispose();
      pocketShapes.leftFoldGeo.dispose();
      pocketShapes.rightFoldGeo.dispose();
      pocketShapes.bottomFoldGeo.dispose();
    };
  }, [pocketShapes]);

  useEffect(() => {
    invalidate();
    const rafId = window.requestAnimationFrame(() => {
      openTargetRef.current = isOpen ? 1 : 0;
      invalidate();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [isOpen, finish, invalidate]);

  useFrame(({ invalidate: requestFrame }, delta) => {
    const root = rootGroupRef.current;
    const flap = flapPivotRef.current;
    const card = cardMeshRef.current;
    const seal = sealGroupRef.current;
    if (!root || !flap || !card || !seal) return;

    const safeDelta = Math.min(delta, 0.05);
    const targetOpen = openTargetRef.current;

    const desiredFlapRotX = targetOpen > 0.5 ? -Math.PI * 0.87 : -0.03;
    const desiredCardY = targetOpen > 0.5 ? 0.75 : -0.16;
    const desiredCardZ = targetOpen > 0.5 ? 0.075 : 0.018;
    const desiredRootY = targetOpen > 0.5 ? -0.28 : 0.04;
    const desiredSealScale = targetOpen > 0.5 ? 0.001 : 1;

    const nextRootRx = THREE.MathUtils.damp(
      root.rotation.x,
      pointerTargetRef.current.rx,
      7,
      safeDelta,
    );
    const nextRootRy = THREE.MathUtils.damp(
      root.rotation.y,
      pointerTargetRef.current.ry,
      7,
      safeDelta,
    );
    const nextRootY = THREE.MathUtils.damp(root.position.y, desiredRootY, 5.8, safeDelta);
    const nextFlapRx = THREE.MathUtils.damp(flap.rotation.x, desiredFlapRotX, 6.2, safeDelta);
    const nextCardY = THREE.MathUtils.damp(card.position.y, desiredCardY, 5.5, safeDelta);
    const nextCardZ = THREE.MathUtils.damp(card.position.z, desiredCardZ, 5.5, safeDelta);
    const nextSealScale = THREE.MathUtils.damp(seal.scale.x, desiredSealScale, 8.5, safeDelta);

    const maxDiff = Math.max(
      Math.abs(nextRootRx - root.rotation.x),
      Math.abs(nextRootRy - root.rotation.y),
      Math.abs(nextRootY - root.position.y),
      Math.abs(nextFlapRx - flap.rotation.x),
      Math.abs(nextCardY - card.position.y),
      Math.abs(nextCardZ - card.position.z),
      Math.abs(nextSealScale - seal.scale.x),
    );

    root.rotation.set(nextRootRx, nextRootRy, 0);
    root.position.y = nextRootY;
    flap.rotation.x = nextFlapRx;
    card.position.y = nextCardY;
    card.position.z = nextCardZ;
    seal.scale.setScalar(nextSealScale);
    seal.visible = nextSealScale > 0.03;

    if (maxDiff > 0.0005) {
      requestFrame();
    }
  });

  return (
    <group
      onPointerMove={(e) => {
        const nx = THREE.MathUtils.clamp(e.pointer.x, -1, 1);
        const ny = THREE.MathUtils.clamp(e.pointer.y, -1, 1);
        pointerTargetRef.current.ry = nx * 0.36;
        pointerTargetRef.current.rx = -ny * 0.22;
        invalidate();
      }}
      onPointerLeave={() => {
        pointerTargetRef.current.rx = 0.05;
        pointerTargetRef.current.ry = -0.18;
        invalidate();
      }}
    >
      <ambientLight intensity={1.25} color="#FFFFFF" />
      <directionalLight position={[3.2, 4.6, 3.8]} intensity={1.38} color="#FFFDF9" />
      <directionalLight position={[-3.0, 2.0, 2.2]} intensity={0.55} color="#FFFFFF" />

      <group
        ref={rootGroupRef}
        rotation={[0.05, -0.18, 0]}
        position={[0, -0.28, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onToggleOpen();
        }}
      >
        <mesh position={[0, -0.18, -0.045]}>
          <boxGeometry args={[2.7, 1.84, 0.038]} />
          <meshStandardMaterial color={finish.envelopeHex} roughness={0.62} metalness={0.05} />
        </mesh>

        <mesh position={[0, -0.15, -0.018]}>
          <planeGeometry args={[2.58, 1.74]} />
          <meshStandardMaterial color={finish.linerHex} roughness={0.55} metalness={0.04} />
        </mesh>

        <mesh ref={cardMeshRef} position={[0, 0.75, 0.075]}>
          <boxGeometry args={[2.18, 2.72, 0.028]} />
          <meshStandardMaterial map={cardTexture} roughness={0.42} metalness={0.03} />
        </mesh>

        <mesh geometry={pocketShapes.leftFoldGeo} position={[0, 0, 0.132]}>
          <meshStandardMaterial color={finish.flapHex} roughness={0.6} metalness={0.05} />
        </mesh>
        <mesh geometry={pocketShapes.rightFoldGeo} position={[0, 0, 0.134]}>
          <meshStandardMaterial color={finish.flapHex} roughness={0.6} metalness={0.05} />
        </mesh>
        <mesh geometry={pocketShapes.bottomFoldGeo} position={[0, 0, 0.146]}>
          <meshStandardMaterial color={finish.envelopeHex} roughness={0.58} metalness={0.05} />
        </mesh>

        <group ref={flapPivotRef} position={[0, 0.74, 0.158]} rotation={[-Math.PI * 0.87, 0, 0]}>
          <mesh geometry={pocketShapes.topFlapGeo}>
            <meshStandardMaterial
              color={finish.flapHex}
              roughness={0.6}
              metalness={0.05}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh geometry={pocketShapes.innerLinerFlapGeo} position={[0, 0, -0.004]}>
            <meshStandardMaterial
              color={finish.linerHex}
              roughness={0.55}
              metalness={0.04}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>

        <group ref={sealGroupRef} position={[0, -0.28, 0.186]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.23, 0.24, 0.042, 40]} />
            <meshStandardMaterial color={finish.sealHex} roughness={0.32} metalness={0.22} />
          </mesh>
          <mesh position={[0, 0, 0.024]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.15, 0.014, 16, 40]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.3} metalness={0.25} />
          </mesh>
        </group>
      </group>

      <ContactShadows
        position={[0, -1.56, 0]}
        opacity={0.26}
        scale={6.4}
        blur={2.4}
        far={3.2}
        frames={1}
      />
    </group>
  );
}

export function EnvelopeShowcaseCanvas({
  finish,
  isOpen,
  onToggleOpen,
  brideName,
  groomName,
  slugPreview,
}: EnvelopeShowcaseCanvasProps) {
  const [dpr, setDpr] = useState<number>(1.5);

  return (
    <div
      className="relative w-full h-[430px] sm:h-[490px] rounded-[2.25rem] overflow-hidden cursor-grab active:cursor-grabbing shadow-[0_28px_70px_-20px_rgba(0,0,0,0.42)] transition-all duration-500"
      style={{ background: finish.stageBgCss }}
    >
      <div className="pointer-events-none absolute top-5 left-5 z-10 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFDF9] text-[#142F32] text-xs font-extrabold shadow-md">
        <span className="w-2 h-2 rounded-full bg-[#FF8B6A]" />
        <span>3D Live · Geser &amp; Klik Amplop</span>
      </div>

      <div className="pointer-events-none hidden sm:inline-flex absolute bottom-5 right-5 z-10 items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#142F32] text-[#F7D969] text-xs font-bold shadow-lg">
        <span>Mulus 60fps di WhatsApp</span>
      </div>

      <Canvas
        frameloop="demand"
        dpr={dpr}
        performance={{ min: 0.5 }}
        camera={{ position: [0, 0.18, 4.55], fov: 35 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <PerformanceMonitor
          onIncline={() => setDpr(1.75)}
          onDecline={() => setDpr(1)}
          flipflops={3}
          onFallback={() => setDpr(1)}
        >
          <EnvelopeScene
            finish={finish}
            isOpen={isOpen}
            onToggleOpen={onToggleOpen}
            brideName={brideName}
            groomName={groomName}
            slugPreview={slugPreview}
          />
        </PerformanceMonitor>
      </Canvas>
    </div>
  );
}
