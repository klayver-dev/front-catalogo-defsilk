export const THEME_STORAGE_KEY = "defsilk:theme";

/** Script inline executado antes de desenhar a página (evita "piscar" branco no modo escuro). */
export const themeInitScript = `(function(){var t=null;try{t=localStorage.getItem("${THEME_STORAGE_KEY}")}catch(e){}if(!t)t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t})();`;
