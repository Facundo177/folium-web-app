import { useState, useRef, useCallback, useEffect } from "react";

const MIN_YEAR = 1800;
const MAX_YEAR = new Date().getFullYear();

/**
 * YearRangeSlider — Componente de barra dual para seleccionar un rango de años.
 *
 * Props:
 *  - yearMin: number | "" — Año mínimo seleccionado
 *  - yearMax: number | "" — Año máximo seleccionado
 *  - onChange: ({ yearMin, yearMax }) => void
 */
export default function YearRangeSlider({ yearMin, yearMax, onChange }) {
  const rangeMin = MIN_YEAR;
  const rangeMax = MAX_YEAR;
  const totalRange = rangeMax - rangeMin;

  // Valores internos (siempre números para los thumbs)
  const effectiveMin = yearMin !== "" && yearMin != null ? Number(yearMin) : rangeMin;
  const effectiveMax = yearMax !== "" && yearMax != null ? Number(yearMax) : rangeMax;

  // State local para interacción fluida (evita re-renders costosos mientras arrastra)
  const [localMin, setLocalMin] = useState(effectiveMin);
  const [localMax, setLocalMax] = useState(effectiveMax);

  // Sincronizar si los props cambian desde fuera
  useEffect(() => {
    setLocalMin(yearMin !== "" && yearMin != null ? Number(yearMin) : rangeMin);
  }, [yearMin, rangeMin]);
  useEffect(() => {
    setLocalMax(yearMax !== "" && yearMax != null ? Number(yearMax) : rangeMax);
  }, [yearMax, rangeMax]);

  const trackRef = useRef(null);

  const getPercent = useCallback(
    (value) => ((value - rangeMin) / totalRange) * 100,
    [rangeMin, totalRange]
  );

  const getYearFromPosition = useCallback(
    (clientX) => {
      const rect = trackRef.current.getBoundingClientRect();
      const percent = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      return Math.round(rangeMin + percent * totalRange);
    },
    [rangeMin, totalRange]
  );

  // Commit final al soltar
  const commitChange = useCallback(
    (newMin, newMax) => {
      const isDefaultRange = newMin <= rangeMin && newMax >= rangeMax;
      onChange({
        yearMin: isDefaultRange ? "" : newMin,
        yearMax: isDefaultRange ? "" : newMax,
      });
    },
    [onChange, rangeMin, rangeMax]
  );

  // Drag handling
  const handlePointerDown = useCallback(
    (thumb) => (e) => {
      e.preventDefault();
      const target = e.currentTarget;
      target.setPointerCapture(e.pointerId);

      const onMove = (moveEvent) => {
        const year = getYearFromPosition(moveEvent.clientX);
        if (thumb === "min") {
          const clamped = Math.min(year, localMax - 1);
          setLocalMin(Math.max(rangeMin, clamped));
        } else {
          const clamped = Math.max(year, localMin + 1);
          setLocalMax(Math.min(rangeMax, clamped));
        }
      };

      const onUp = () => {
        target.removeEventListener("pointermove", onMove);
        target.removeEventListener("pointerup", onUp);
        // Commit con los valores más actuales
        if (thumb === "min") {
          setLocalMin((currentMin) => {
            setLocalMax((currentMax) => {
              commitChange(currentMin, currentMax);
              return currentMax;
            });
            return currentMin;
          });
        } else {
          setLocalMax((currentMax) => {
            setLocalMin((currentMin) => {
              commitChange(currentMin, currentMax);
              return currentMin;
            });
            return currentMax;
          });
        }
      };

      target.addEventListener("pointermove", onMove);
      target.addEventListener("pointerup", onUp);
    },
    [getYearFromPosition, localMin, localMax, rangeMin, rangeMax, commitChange]
  );

  // Posiciones en porcentaje
  const minPercent = getPercent(localMin);
  const maxPercent = getPercent(localMax);

  const isFiltered =
    (yearMin !== "" && yearMin != null) || (yearMax !== "" && yearMax != null);

  return (
    <div className="flex flex-col gap-4">
      {/* Labels de los años seleccionados */}
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-on-surface tabular-nums">
          {localMin}
        </span>
        <span className="text-[10px] text-on-surface-variant uppercase tracking-widest">
          hasta
        </span>
        <span className="text-xs font-bold text-on-surface tabular-nums">
          {localMax}
        </span>
      </div>

      {/* Track del slider */}
      <div
        ref={trackRef}
        className="relative w-full h-2 bg-outline-variant/30 rounded-full cursor-pointer"
        onClick={(e) => {
          const year = getYearFromPosition(e.clientX);
          const distToMin = Math.abs(year - localMin);
          const distToMax = Math.abs(year - localMax);
          if (distToMin <= distToMax) {
            const newMin = Math.min(year, localMax - 1);
            setLocalMin(newMin);
            commitChange(newMin, localMax);
          } else {
            const newMax = Math.max(year, localMin + 1);
            setLocalMax(newMax);
            commitChange(localMin, newMax);
          }
        }}
      >
        {/* Rango activo */}
        <div
          className="absolute top-0 h-full bg-primary rounded-full"
          style={{
            left: `${minPercent}%`,
            width: `${maxPercent - minPercent}%`,
          }}
        />

        {/* Thumb mínimo */}
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 bg-primary border-2 border-surface-container rounded-full shadow-md cursor-grab active:cursor-grabbing hover:scale-110 transition-transform touch-none z-10"
          style={{ left: `${minPercent}%` }}
          onPointerDown={handlePointerDown("min")}
          role="slider"
          aria-label="Año mínimo"
          aria-valuemin={rangeMin}
          aria-valuemax={rangeMax}
          aria-valuenow={localMin}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
              const newVal = Math.max(rangeMin, localMin - 1);
              setLocalMin(newVal);
              commitChange(newVal, localMax);
            } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
              const newVal = Math.min(localMax - 1, localMin + 1);
              setLocalMin(newVal);
              commitChange(newVal, localMax);
            }
          }}
        />

        {/* Thumb máximo */}
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 bg-primary border-2 border-surface-container rounded-full shadow-md cursor-grab active:cursor-grabbing hover:scale-110 transition-transform touch-none z-10"
          style={{ left: `${maxPercent}%` }}
          onPointerDown={handlePointerDown("max")}
          role="slider"
          aria-label="Año máximo"
          aria-valuemin={rangeMin}
          aria-valuemax={rangeMax}
          aria-valuenow={localMax}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
              const newVal = Math.max(localMin + 1, localMax - 1);
              setLocalMax(newVal);
              commitChange(localMin, newVal);
            } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
              const newVal = Math.min(rangeMax, localMax + 1);
              setLocalMax(newVal);
              commitChange(localMin, newVal);
            }
          }}
        />
      </div>

      {/* Escala de referencia */}
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-on-surface-variant/60">{rangeMin}</span>
        <span className="text-[10px] text-on-surface-variant/60">{rangeMax}</span>
      </div>

      {/* Botón para restablecer */}
      {isFiltered && (
        <button
          onClick={() => {
            setLocalMin(rangeMin);
            setLocalMax(rangeMax);
            onChange({ yearMin: "", yearMax: "" });
          }}
          className="text-xs text-on-surface-variant hover:text-primary transition-colors text-left uppercase tracking-widest font-bold"
        >
          Restablecer Fechas
        </button>
      )}
    </div>
  );
}
