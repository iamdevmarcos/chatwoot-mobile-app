/**
 * Liga/desliga do teste de fonte. Vale para o app inteiro.
 *
 * true  — texto em Instrument Sans; títulos (semibold e bold) em Bricolage Grotesque.
 * false — fonte atual: Inter, e no iOS a fonte do sistema.
 *
 * Recarrega o app depois de mudar.
 */
export const USE_PLATFORM_FONTS = true;

/** Títulos no teste. Texto menor fica em 0. A fonte atual não usa este valor. */
export const PLATFORM_LETTER_SPACING = -0.6;

/**
 * Nomes que o app já usa. O teste troca o arquivo por trás do nome,
 * então cada tela muda junto, sem reescrever os estilos.
 */
export const FONT = {
  regular: 'Inter-400-20',
  regularPlus: 'Inter-420-20',
  medium: 'Inter-500-24',
  titleSoft: 'Inter-580-24',
  title: 'Inter-600-20',
} as const;

export const PLATFORM_FONT_FAMILIES: ReadonlySet<string> = new Set(Object.values(FONT));
