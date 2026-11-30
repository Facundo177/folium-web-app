import FilterSection from "./FilterSection";
import YearRangeSlider from "./YearRangeSlider";

export default function FilterSidebar({
  // Géneros
  categories,
  activeCategory,
  setActiveCategory,
  // Rango de Años
  yearMin,
  yearMax,
  onYearRangeChange,
}) {

  return (
    <div className="bg-surface-container rounded-md p-5 border border-outline-variant/50 shadow-md">
      
      {/* SECCIÓN GÉNEROS */}
      <FilterSection title="Géneros" defaultOpen={true}>
        <div className="flex flex-col gap-3 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
          <button
            onClick={() => setActiveCategory(null)}
            className={`text-left text-xs uppercase tracking-widest transition-colors ${
              !activeCategory 
                ? "text-primary font-bold" 
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            Todas
          </button>
          {categories?.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`text-left text-xs uppercase tracking-widest transition-colors ${
                activeCategory === cat 
                  ? "text-primary font-bold" 
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </FilterSection>

      {/* SECCIÓN AÑO DE PUBLICACIÓN — Slider de Rango */}
      <FilterSection title="Año de Edición" defaultOpen={false}>
        <YearRangeSlider
          yearMin={yearMin}
          yearMax={yearMax}
          onChange={onYearRangeChange}
        />
      </FilterSection>

    </div>
  );
}
