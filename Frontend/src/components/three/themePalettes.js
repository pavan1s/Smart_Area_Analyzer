export function getThemePalette(theme) {
  switch (theme) {
    case 'Wedding':
      return {
        primary: '#be185d',      // Deep rose
        secondary: '#d97706',    // Brushed gold
        accent: '#fbcfe8',       // Soft blush
        cloth: '#fff1f2',        // Ivory blush linen
        chair: '#f8fafc',        // White Chiavari
        cushion: '#f472b6',
        runner: '#9d174d',
        wall: '#f1f5f9',
        floor: '#f8fafc',
        light: '#fde68a',
      }
    case 'Housewarming':
      return {
        primary: '#d97706',      // Marigold gold
        secondary: '#b45309',    // Warm bronze
        accent: '#fef3c7',       // Cream silk
        cloth: '#fffbeb',
        chair: '#fef3c7',
        cushion: '#ea580c',
        runner: '#b45309',
        wall: '#f5f5f4',
        floor: '#fafaf9',
        light: '#fdba74',
      }
    case 'Corporate':
      return {
        primary: '#0369a1',      // Executive blue
        secondary: '#4f46e5',    // Indigo
        accent: '#e0f2fe',
        cloth: '#f8fafc',
        chair: '#334155',
        cushion: '#0284c7',
        runner: '#1e3a8a',
        wall: '#e2e8f0',
        floor: '#f1f5f9',
        light: '#7dd3fc',
      }
    default: // Birthday
      return {
        primary: '#0284c7',      // Sky blue
        secondary: '#ec4899',    // Festive pink
        accent: '#bae6fd',
        cloth: '#f8fafc',
        chair: '#ffffff',
        cushion: '#38bdf8',
        runner: '#0369a1',
        wall: '#f1f5f9',
        floor: '#f8fafc',
        light: '#7dd3fc',
      }
  }
}
