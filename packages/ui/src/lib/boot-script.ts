/**
 * Módulo sin React: se puede importar desde componentes de servidor (layout de Next.js).
 */
export const PREFERENCES_STORAGE_KEY = "veritas.preferences.v1";

/**
 * Script mínimo que se ejecuta antes de pintar la página (web con SSR) para evitar
 * un destello del tema equivocado. Solo acepta valores de una lista cerrada.
 */
export const PREFERENCES_BOOT_SCRIPT = `(function(){try{var d=document.documentElement,p=JSON.parse(localStorage.getItem(${JSON.stringify(
  PREFERENCES_STORAGE_KEY,
)})||"{}")||{};var t=p.theme==="dark"||p.theme==="light"?p.theme:(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");d.dataset.theme=t;d.dataset.textSize=["normal","grande","muy-grande"].indexOf(p.textSize)>=0?p.textSize:"normal";if(p.motion==="reduced"||p.motion==="full")d.dataset.motion=p.motion;if(p.highContrast===true)d.dataset.contrast="high";}catch(e){document.documentElement.dataset.theme="light";}})();`;
