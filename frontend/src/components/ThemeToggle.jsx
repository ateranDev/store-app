import { useState } from "react";
import { Moon, Sun } from "lucide-react";

const CLAVE_TEMA = "mi-negocio-tema";

function ThemeToggle() {
  const [oscuro, setOscuro] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );

  const alternar = () => {
    const raiz = document.documentElement;
    const siguiente = !oscuro;

    raiz.classList.add("theme-transition");
    raiz.classList.toggle("dark", siguiente);
    window.setTimeout(() => raiz.classList.remove("theme-transition"), 280);

    try {
      localStorage.setItem(CLAVE_TEMA, siguiente ? "oscuro" : "claro");
    } catch (error) {
      console.warn("No se pudo guardar la preferencia de tema:", error);
    }
    setOscuro(siguiente);
  };

  return (
    <button
      type="button"
      onClick={alternar}
      className="ui-icon-btn"
      aria-label={oscuro ? "Activar tema claro" : "Activar tema oscuro"}
      title={oscuro ? "Activar tema claro" : "Activar tema oscuro"}
      aria-pressed={oscuro}
    >
      {oscuro ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}

export default ThemeToggle;
