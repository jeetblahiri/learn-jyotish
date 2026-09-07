"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  ASPECT_COUNTS,
  SIGNS,
  type JyotishChart,
  type PlanetName,
} from "@/lib/jyotish";
import styles from "./Laboratory.module.css";

export const PLANET_COLORS: Record<PlanetName, string> = {
  Sun: "#edbe72",
  Moon: "#d9e3ee",
  Mercury: "#9ed1ad",
  Venus: "#e3c2b0",
  Mars: "#e98c78",
  Jupiter: "#d9bd8b",
  Saturn: "#abc3dc",
  Rahu: "#b8a5d7",
  Ketu: "#b4bfb8",
};
const rad = (d: number) => (d * Math.PI) / 180;
type Point3 = [number, number, number];
function spherical(lon: number, lat = 0, r = 1): Point3 {
  return [
    r * Math.cos(rad(lat)) * Math.cos(rad(lon)),
    r * Math.cos(rad(lat)) * Math.sin(rad(lon)),
    r * Math.sin(rad(lat)),
  ];
}
function project(p: Point3, rotation: number, tilt: number, zoom: number) {
  const r = rad(rotation),
    t = rad(tilt);
  const x = p[0] * Math.cos(r) - p[1] * Math.sin(r),
    y = p[0] * Math.sin(r) + p[1] * Math.cos(r);
  const yy = y * Math.cos(t) - p[2] * Math.sin(t),
    z = y * Math.sin(t) + p[2] * Math.cos(t);
  const perspective = 4 / (4 - z * 0.5);
  return {
    x: 400 + x * 240 * zoom * perspective,
    y: 255 - yy * 240 * zoom * perspective,
    z,
  };
}
function pointsPath(points: Point3[], r: number, t: number, z: number) {
  return points
    .map((p, i) => {
      const q = project(p, r, t, z);
      return `${i ? "L" : "M"}${q.x.toFixed(2)},${q.y.toFixed(2)}`;
    })
    .join(" ");
}
export default function CelestialScene({
  chart,
  selected,
  onSelect,
  mode = "3d",
  layers,
  showAspects = false,
  isolated = false,
  comparison,
  onMove,
  trajectory = [],
}: {
  chart: JyotishChart;
  selected: PlanetName;
  onSelect: (p: PlanetName) => void;
  mode?: "3d" | "2d";
  layers: { zodiac: boolean; nakshatras: boolean; grid: boolean };
  showAspects?: boolean;
  isolated?: boolean;
  comparison?: JyotishChart | null;
  onMove?: (p: PlanetName, longitude: number) => void;
  trajectory?: number[];
}) {
  const [rotation, setRotation] = useState(-35),
    [tilt, setTilt] = useState(48),
    [zoom, setZoom] = useState(0.88),
    [webgl, setWebgl] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null),
    svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{
    x: number;
    y: number;
    r: number;
    t: number;
    planet?: PlanetName;
    moved: boolean;
  } | null>(null);
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const r = mode === "2d" ? -90 : rotation,
    t = mode === "2d" ? 0 : tilt;
  const rings = useMemo(() => {
    const result: { p: Point3[]; alpha: number; color: string }[] = [];
    const circle = (
      lat: number,
      radius: number,
      alpha: number,
      color = "#7b9aaa",
    ) =>
      result.push({
        p: Array.from({ length: 121 }, (_, i) => spherical(i * 3, lat, radius)),
        alpha,
        color,
      });
    if (layers.grid) {
      [-60, -30, 30, 60].forEach((lat) => circle(lat, 1, 0.17));
      for (let lon = 0; lon < 180; lon += 30)
        result.push({
          p: Array.from({ length: 121 }, (_, i) => {
            const a = rad(i * 3),
              l = rad(lon);
            return [
              Math.cos(a) * Math.cos(l),
              Math.cos(a) * Math.sin(l),
              Math.sin(a),
            ];
          }),
          alpha: 0.17,
          color: "#7b9aaa",
        });
    }
    circle(0, 1, 0.65, "#8fa8b7");
    circle(0, 1.17, 0.42);
    circle(0, 1.3, 0.22);
    if (layers.zodiac)
      for (let i = 0; i < 12; i++)
        result.push({
          p: [spherical(i * 30, 0, 1), spherical(i * 30, 0, 1.17)],
          alpha: 0.42,
          color: "#839daa",
        });
    if (layers.nakshatras) {
      circle(0, 1.22, 0.28);
      for (let i = 0; i < 108; i++)
        result.push({
          p: [
            spherical((i * 360) / 108, 0, i % 4 === 0 ? 1.17 : 1.2),
            spherical((i * 360) / 108, 0, 1.22),
          ],
          alpha: i % 4 === 0 ? 0.65 : 0.25,
          color: "#b6ad93",
        });
    }
    return result;
  }, [layers]);
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const gl = element.getContext("webgl", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: false,
    });
    if (!gl) return;
    const makeShader = (type: number, source: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };
    const vs = makeShader(
      gl.VERTEX_SHADER,
      "attribute vec2 position; attribute vec4 color; varying vec4 vColor; void main(){gl_Position=vec4(position,0.,1.);vColor=color;gl_PointSize=1.5;}",
    );
    const fs = makeShader(
      gl.FRAGMENT_SHADER,
      "precision mediump float; varying vec4 vColor; void main(){gl_FragColor=vColor;}",
    );
    if (!vs || !fs) return;
    const program = gl.createProgram()!;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    const buffer = gl.createBuffer()!;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const position = gl.getAttribLocation(program, "position"),
      color = gl.getAttribLocation(program, "color");
    gl.enableVertexAttribArray(position);
    gl.enableVertexAttribArray(color);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(color, 4, gl.FLOAT, false, 24, 8);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const vertices: number[] = [];
    for (const ring of rings) {
      const hex = ring.color.slice(1);
      const rgb = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
      for (let i = 1; i < ring.p.length; i++)
        for (const point of [ring.p[i - 1], ring.p[i]]) {
          const q = project(point, r, t, zoom);
          vertices.push(
            q.x / 400 - 1,
            1 - q.y / 255,
            ...rgb,
            ring.alpha * (q.z < 0 ? 0.48 : 1),
          );
        }
    }
    const render = () => {
      const box = element.parentElement!.getBoundingClientRect();
      const scale = Math.min(box.width / 800, box.height / 510);
      const width = 800 * scale;
      const height = 510 * scale;
      element.style.width = `${width}px`;
      element.style.height = `${height}px`;
      element.style.left = `${(box.width - width) / 2}px`;
      element.style.top = `${(box.height - height) / 2}px`;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      element.width = Math.max(1, Math.round(width * dpr));
      element.height = Math.max(1, Math.round(height * dpr));
      gl.viewport(0, 0, element.width, element.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array(vertices),
        gl.STATIC_DRAW,
      );
      gl.drawArrays(gl.LINES, 0, vertices.length / 6);
    };
    // The canvas and SVG use the same aspect-ratio-preserving coordinate system.
    render();
    const observer = new ResizeObserver(render);
    observer.observe(element.parentElement!);
    queueMicrotask(() => setWebgl(true));
    const lost = (e: Event) => {
      e.preventDefault();
      setWebgl(false);
    };
    element.addEventListener("webglcontextlost", lost);
    return () => {
      observer.disconnect();
      element.removeEventListener("webglcontextlost", lost);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [rings, r, t, zoom]);
  const selectedPosition = chart.positions.find((p) => p.name === selected)!;
  const planets = chart.positions
    .filter((p) => !isolated || p.name === selected)
    .map((p) => ({ ...p, point: project(spherical(p.longitude), r, t, zoom) }))
    .sort((a, b) => a.point.z - b.point.z);
  return (
    <div className={styles.scene}>
      <canvas ref={canvas} className={styles.sceneCanvas} aria-hidden="true" />
      <svg
        ref={svg}
        viewBox="0 0 800 510"
        className={styles.sceneOverlay}
        role="group"
        tabIndex={0}
        aria-label={`${mode === "3d" ? "3D" : "2D"} geocentric celestial instrument. Arrow keys rotate, plus and minus zoom. Select a planet to inspect its coordinates.`}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === "ArrowLeft") setRotation((v) => v - 5);
          else if (e.key === "ArrowRight") setRotation((v) => v + 5);
          else if (e.key === "ArrowUp") setTilt((v) => Math.min(80, v + 5));
          else if (e.key === "ArrowDown") setTilt((v) => Math.max(-70, v - 5));
          else if (e.key === "+" || e.key === "=")
            setZoom((v) => Math.min(1.1, v + 0.05));
          else if (e.key === "-") setZoom((v) => Math.max(0.55, v - 0.05));
          else if (e.key === "Home") {
            setRotation(-35);
            setTilt(48);
            setZoom(0.88);
          } else return;
          e.preventDefault();
        }}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          const planet = (e.target as Element)
            .closest("[data-planet]")
            ?.getAttribute("data-planet") as PlanetName | undefined;
          if (planet && !(onMove && mode === "2d")) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = {
            x: e.clientX,
            y: e.clientY,
            r: rotation,
            t: tilt,
            planet,
            moved: false,
          };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          d.moved =
            d.moved ||
            Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 4;
          if (d.planet && onMove && mode === "2d") {
            const matrix = svg.current?.getScreenCTM();
            if (!matrix) return;
            const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(
              matrix.inverse(),
            );
            onMove(
              d.planet,
              ((((Math.atan2(-(point.y - 255), point.x - 400) * 180) / Math.PI +
                90) %
                360) +
                360) %
                360,
            );
          } else if (mode === "3d") {
            setRotation(d.r + (e.clientX - d.x) * 0.3);
            setTilt(
              Math.max(-70, Math.min(80, d.t - (e.clientY - d.y) * 0.25)),
            );
          }
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
      >
        <defs>
          <radialGradient id={`${id}atmosphere`}>
            <stop offset="0" stopColor="#477385" stopOpacity=".08" />
            <stop offset=".8" stopColor="#274359" stopOpacity=".12" />
            <stop offset="1" stopColor="#42677a" stopOpacity="0" />
          </radialGradient>
          {chart.positions.map((p) => (
            <radialGradient
              key={p.name}
              id={`${id}${p.name}`}
              cx="32%"
              cy="25%"
            >
              <stop offset="0" stopColor="#f9f6e6" />
              <stop offset=".36" stopColor={PLANET_COLORS[p.name]} />
              <stop offset="1" stopColor="#213041" />
            </radialGradient>
          ))}
        </defs>
        {Array.from({ length: 145 }, (_, i) => (
          <circle
            key={i}
            cx={((i * 139.71 + 47) % 790) + 5}
            cy={((i * 73.13 + 23) % 490) + 10}
            r={i % 9 === 0 ? 1 : 0.55}
            fill="#bbd4e9"
            opacity={0.13 + (i % 6) * 0.055}
          />
        ))}
        <circle
          cx="400"
          cy="255"
          r={250 * zoom}
          fill={`url(#${id}atmosphere)`}
        />
        {!webgl &&
          rings.map((ring, i) => (
            <path
              key={i}
              d={pointsPath(ring.p, r, t, zoom)}
              stroke={ring.color}
              strokeWidth=".7"
              fill="none"
              opacity={ring.alpha}
            />
          ))}
        {layers.zodiac &&
          SIGNS.map((sign, i) => {
            const q = project(spherical(i * 30 + 15, 0, 1.085), r, t, zoom);
            return (
              <text
                key={sign}
                x={q.x}
                y={q.y}
                className={styles.sceneLabel}
                textAnchor="middle"
                dominantBaseline="middle"
                opacity={q.z < 0 ? 0.58 : 0.95}
                style={{ fontSize: 10 }}
              >
                {sign.toUpperCase().slice(0, 3)}
              </text>
            );
          })}
        {[0, 90, 180, 270].map((l) => {
          const q = project(spherical(l, 0, 1.37), r, t, zoom);
          return (
            <text
              key={l}
              x={q.x}
              y={q.y}
              fill="#728ca1"
              fontSize="10"
              textAnchor="middle"
            >
              {l}°
            </text>
          );
        })}
        {trajectory.length > 1 && (
          <path
            d={pointsPath(
              trajectory.map((l) => spherical(l, 0, 0.97)),
              r,
              t,
              zoom,
            )}
            fill="none"
            stroke={PLANET_COLORS[selected]}
            strokeDasharray="3 4"
            strokeWidth="2"
            opacity=".7"
          />
        )}
        {showAspects &&
          ASPECT_COUNTS[selected].map((count) => {
            const from = project(
                spherical(selectedPosition.longitude),
                r,
                t,
                zoom,
              ),
              to = project(
                spherical(selectedPosition.longitude + (count - 1) * 30),
                r,
                t,
                zoom,
              );
            return (
              <g key={count}>
                <line
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke={PLANET_COLORS[selected]}
                  strokeWidth="1"
                  strokeDasharray="3 5"
                  opacity=".55"
                />
                <circle
                  cx={to.x}
                  cy={to.y}
                  r="4"
                  fill="none"
                  stroke={PLANET_COLORS[selected]}
                />
              </g>
            );
          })}
        {comparison &&
          comparison.positions
            .filter((p) => p.name === selected)
            .map((p) => {
              const q = project(spherical(p.longitude), r, t, zoom);
              return (
                <g key={p.name} opacity=".65">
                  <circle
                    cx={q.x}
                    cy={q.y}
                    r="12"
                    fill="none"
                    stroke={PLANET_COLORS[p.name]}
                    strokeDasharray="3 3"
                  />
                  <text
                    x={q.x}
                    y={q.y + 28}
                    className={styles.planetDegree}
                    textAnchor="middle"
                  >
                    original
                  </text>
                </g>
              );
            })}
        <circle cx="400" cy="255" r="3" fill="#8bb8c2" />
        <circle
          cx="400"
          cy="255"
          r="10"
          fill="none"
          stroke="#598691"
          opacity=".5"
        />
        <text
          x="400"
          y="283"
          fontSize="9"
          letterSpacing="2"
          fill="#85a5b8"
          textAnchor="middle"
        >
          EARTH
        </text>
        {planets.map((p, i) => {
          const q = p.point,
            active = p.name === selected;
          const close = planets.some(
            (o, j) =>
              j < i && Math.hypot(o.point.x - q.x, o.point.y - q.y) < 42,
          );
          const labelY = q.y + (close ? 36 : -25);
          return (
            <g
              key={p.name}
              className={styles.planetHit}
              data-planet={p.name}
              role="button"
              tabIndex={0}
              aria-pressed={active}
              aria-label={`Select ${p.name}, ${p.longitude.toFixed(2)} degrees sidereal, ${SIGNS[p.sign]}, house ${p.house}${p.retrograde ? ", retrograde" : ""}`}
              onClick={() => onSelect(p.name)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(p.name);
                }
              }}
            >
              {active && (
                <>
                  <line
                    x1="400"
                    y1="255"
                    x2={q.x}
                    y2={q.y}
                    stroke={PLANET_COLORS[p.name]}
                    strokeWidth=".65"
                    opacity=".45"
                  />
                  <circle
                    cx={q.x}
                    cy={q.y}
                    r="25"
                    fill={PLANET_COLORS[p.name]}
                    opacity=".045"
                  />
                  <circle
                    cx={q.x}
                    cy={q.y}
                    r="17"
                    fill="none"
                    stroke={PLANET_COLORS[p.name]}
                    opacity=".45"
                    strokeWidth=".6"
                  />
                </>
              )}
              <circle cx={q.x} cy={q.y} r="19" fill="transparent" />
              <circle
                cx={q.x}
                cy={q.y}
                r={
                  p.name === "Sun"
                    ? 9
                    : p.name === "Jupiter"
                      ? 8
                      : active
                        ? 7
                        : 5.5
                }
                fill={`url(#${id}${p.name})`}
                stroke={PLANET_COLORS[p.name]}
                strokeWidth=".3"
              />
              {p.name === "Saturn" && (
                <ellipse
                  cx={q.x}
                  cy={q.y}
                  rx="14"
                  ry="4"
                  fill="none"
                  stroke={PLANET_COLORS.Saturn}
                  strokeWidth="1.4"
                  transform={`rotate(-25 ${q.x} ${q.y})`}
                  opacity=".8"
                />
              )}
              <text
                x={q.x}
                y={labelY}
                className={styles.planetLabel}
                textAnchor="middle"
                style={{ fill: active ? PLANET_COLORS[p.name] : undefined }}
              >
                {p.name}
                {p.retrograde ? " ℞" : ""}
              </text>
              {active && (
                <text
                  x={q.x}
                  y={labelY + 15}
                  className={styles.planetDegree}
                  textAnchor="middle"
                >
                  {p.degree.toFixed(2)}° {SIGNS[p.sign]}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <span className={styles.sceneHint}>
        {mode === "3d"
          ? "↔ Drag to orbit · + / − to zoom"
          : onMove
            ? "Drag a planet to change its longitude"
            : "Select a planet to inspect"}
      </span>
      <div className={styles.sceneControls}>
        <button
          aria-label="Zoom out"
          onClick={() => setZoom((v) => Math.max(0.55, v - 0.08))}
        >
          −
        </button>
        <button
          aria-label="Zoom in"
          onClick={() => setZoom((v) => Math.min(1.1, v + 0.08))}
        >
          +
        </button>
        <button
          aria-label="Reset celestial view"
          onClick={() => {
            setRotation(-35);
            setTilt(48);
            setZoom(0.88);
          }}
        >
          ↺
        </button>
      </div>
    </div>
  );
}
